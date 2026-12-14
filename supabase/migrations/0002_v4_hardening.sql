-- Jeevan360 V4.0 Hardening Migration
-- 1. Prevents duplicate active cycles per user under concurrency
-- 2. Enforces affordability guardrails and assumption locking at the database level
-- 3. Adds transactional RPCs for cycle creation, sequential recording, and LIFO undo

-- Add persona_key to protection_cycles
alter table public.protection_cycles
  add column if not exists persona_key text not null default 'rahul'
  check (persona_key in ('rahul', 'asha', 'imran', 'neha', 'rajesh', 'custom'));

-- Enforce at most ONE active cycle per user at the database level
create unique index if not exists idx_one_active_cycle_per_user
  on public.protection_cycles (user_id)
  where (is_active = true);

-- Trigger: prevent mutating cycle assumptions once any contribution record exists
create or replace function public.guard_locked_cycle_assumptions()
returns trigger
language plpgsql
as $$
declare
  rec_count integer;
begin
  if (
    new.premium_target_inr is distinct from old.premium_target_inr or
    new.opening_reserve_inr is distinct from old.opening_reserve_inr or
    new.surplus_cap_pct is distinct from old.surplus_cap_pct or
    new.weekly_buffer_inr is distinct from old.weekly_buffer_inr or
    new.total_weeks is distinct from old.total_weeks
  ) then
    select count(*) into rec_count
    from public.contribution_records
    where cycle_id = old.id;

    if rec_count > 0 then
      raise exception 'ASSUMPTIONS_LOCKED: Cycle assumptions cannot be modified after contributions are recorded.'
        using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_locked_cycle_assumptions on public.protection_cycles;
create trigger trg_guard_locked_cycle_assumptions
  before update on public.protection_cycles
  for each row execute procedure public.guard_locked_cycle_assumptions();

-- Transactional RPC: atomically deactivate old active cycles, create new cycle + weeks
create or replace function public.create_active_cycle(
  p_title text,
  p_persona_key text,
  p_scenario_key text,
  p_premium integer,
  p_opening integer,
  p_cap integer,
  p_buffer integer,
  p_due_date date,
  p_weeks jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_cycle_id uuid;
  v_total_weeks integer;
  v_item jsonb;
  v_idx integer := 0;
begin
  if v_user_id is null then
    raise exception 'UNAUTHORIZED' using errcode = '42501';
  end if;

  v_total_weeks := jsonb_array_length(p_weeks);
  if v_total_weeks is null or v_total_weeks < 1 or v_total_weeks > 12 then
    raise exception 'INVALID_WEEKS_COUNT' using errcode = '22023';
  end if;

  -- Lock and deactivate any existing active cycles for this user
  update public.protection_cycles
  set is_active = false, updated_at = now()
  where user_id = v_user_id and is_active = true;

  insert into public.protection_cycles (
    user_id,
    title,
    persona_key,
    scenario_key,
    premium_target_inr,
    opening_reserve_inr,
    surplus_cap_pct,
    weekly_buffer_inr,
    total_weeks,
    due_date,
    is_active
  )
  values (
    v_user_id,
    coalesce(nullif(trim(p_title), ''), 'Illustrative Monthly Life Policy'),
    coalesce(p_persona_key, 'rahul'),
    coalesce(p_scenario_key, 'variable'),
    p_premium,
    p_opening,
    p_cap,
    p_buffer,
    v_total_weeks,
    p_due_date,
    true
  )
  returning id into v_cycle_id;

  for v_item in select * from jsonb_array_elements(p_weeks)
  loop
    v_idx := v_idx + 1;
    insert into public.cycle_weeks (
      cycle_id,
      week_number,
      net_income_inr,
      essential_expenses_inr
    )
    values (
      v_cycle_id,
      v_idx,
      greatest(0, least(1000000, coalesce((v_item->>'income')::integer, 0))),
      greatest(0, least(1000000, coalesce((v_item->>'cost')::integer, 0)))
    );
  end loop;

  return v_cycle_id;
end;
$$;

-- Transactional RPC: lock cycle, verify APE guardrails in PostgreSQL, insert next week record
create or replace function public.record_week_contribution(
  p_cycle_id uuid,
  p_contribution integer,
  p_suggested integer default 0
)
returns public.contribution_records
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_cycle public.protection_cycles%rowtype;
  v_recorded_count integer;
  v_recorded_sum integer;
  v_next_week integer;
  v_week public.cycle_weeks%rowtype;
  v_disposable integer;
  v_capacity integer;
  v_actual integer;
  v_goal integer;
  v_max_allowed integer;
  v_inserted public.contribution_records%rowtype;
begin
  if v_user_id is null then
    raise exception 'UNAUTHORIZED' using errcode = '42501';
  end if;

  -- Lock cycle row to serialize concurrent recording attempts
  select * into v_cycle
  from public.protection_cycles
  where id = p_cycle_id and user_id = v_user_id
  for update;

  if not found then
    raise exception 'CYCLE_NOT_FOUND' using errcode = 'P0002';
  end if;

  select count(*), coalesce(sum(contribution_inr), 0)
  into v_recorded_count, v_recorded_sum
  from public.contribution_records
  where cycle_id = p_cycle_id;

  if v_recorded_count >= v_cycle.total_weeks then
    raise exception 'CYCLE_COMPLETE' using errcode = 'P0001';
  end if;

  v_next_week := v_recorded_count + 1;

  select * into v_week
  from public.cycle_weeks
  where cycle_id = p_cycle_id and week_number = v_next_week;

  if not found then
    raise exception 'WEEK_NOT_FOUND' using errcode = 'P0002';
  end if;

  -- Authoritative DB-level APE affordability guardrail calculation
  v_disposable := greatest(0, v_week.net_income_inr - v_week.essential_expenses_inr - v_cycle.weekly_buffer_inr);
  v_capacity := floor((v_disposable::numeric * v_cycle.surplus_cap_pct::numeric) / 100.0)::integer;
  v_actual := v_cycle.opening_reserve_inr + v_recorded_sum;
  v_goal := greatest(0, v_cycle.premium_target_inr - v_actual);
  v_max_allowed := least(v_goal, v_capacity);

  if p_contribution < 0 or p_contribution > v_max_allowed then
    raise exception 'GUARDRAIL_VIOLATION: Contribution % exceeds allowed range 0..%', p_contribution, v_max_allowed
      using errcode = '22023';
  end if;

  insert into public.contribution_records (
    cycle_id,
    week_number,
    net_income_inr,
    essential_expenses_inr,
    affordable_limit_inr,
    suggested_amount_inr,
    contribution_inr,
    reserve_after_inr
  )
  values (
    p_cycle_id,
    v_next_week,
    v_week.net_income_inr,
    v_week.essential_expenses_inr,
    v_max_allowed,
    greatest(0, least(v_max_allowed, coalesce(p_suggested, 0))),
    p_contribution,
    v_actual + p_contribution
  )
  returning * into v_inserted;

  return v_inserted;
end;
$$;

-- Transactional RPC: LIFO undo of the latest recorded week
create or replace function public.undo_last_contribution(
  p_cycle_id uuid
)
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_cycle_id uuid;
  v_latest_id uuid;
  v_latest_week integer;
begin
  if v_user_id is null then
    raise exception 'UNAUTHORIZED' using errcode = '42501';
  end if;

  select id into v_cycle_id
  from public.protection_cycles
  where id = p_cycle_id and user_id = v_user_id
  for update;

  if not found then
    raise exception 'CYCLE_NOT_FOUND' using errcode = 'P0002';
  end if;

  select id, week_number into v_latest_id, v_latest_week
  from public.contribution_records
  where cycle_id = p_cycle_id
  order by week_number desc
  limit 1;

  if not found then
    raise exception 'NO_RECORDS_TO_UNDO' using errcode = 'P0002';
  end if;

  delete from public.contribution_records where id = v_latest_id;
  return v_latest_week;
end;
$$;
