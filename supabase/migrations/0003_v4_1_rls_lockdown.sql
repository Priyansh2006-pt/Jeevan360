-- Jeevan360 V4.1 Security Lockdown Migration
-- 1. Replaces permissive FOR ALL RLS policies with SELECT-only policies on cycle/week/record tables
-- 2. Routes ALL mutations through validated SECURITY DEFINER RPCs with explicit auth.uid() ownership checks
-- 3. Revokes PUBLIC execute privileges and grants EXECUTE only to authenticated role

-- Ensure RLS remains strictly enabled on all tables
alter table public.profiles enable row level security;
alter table public.protection_cycles enable row level security;
alter table public.cycle_weeks enable row level security;
alter table public.contribution_records enable row level security;

-- Drop permissive direct-write policies
drop policy if exists "Users can manage own cycles" on public.protection_cycles;
drop policy if exists "Users can manage weeks of own cycles" on public.cycle_weeks;
drop policy if exists "Users can manage records of own cycles" on public.contribution_records;

-- Replace with SELECT-only RLS policies for authenticated users
drop policy if exists "Users can view own cycles" on public.protection_cycles;
create policy "Users can view own cycles"
  on public.protection_cycles for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can view weeks of own cycles" on public.cycle_weeks;
create policy "Users can view weeks of own cycles"
  on public.cycle_weeks for select
  to authenticated
  using (
    exists (
      select 1 from public.protection_cycles c
      where c.id = cycle_weeks.cycle_id and c.user_id = auth.uid()
    )
  );

drop policy if exists "Users can view records of own cycles" on public.contribution_records;
create policy "Users can view records of own cycles"
  on public.contribution_records for select
  to authenticated
  using (
    exists (
      select 1 from public.protection_cycles c
      where c.id = contribution_records.cycle_id and c.user_id = auth.uid()
    )
  );

-- Harden existing RPCs to SECURITY DEFINER with fixed search_path
alter function public.create_active_cycle(
  text, text, text, integer, integer, integer, integer, date, jsonb
) security definer set search_path = public;

alter function public.record_week_contribution(
  uuid, integer, integer
) security definer set search_path = public;

alter function public.undo_last_contribution(
  uuid
) security definer set search_path = public;

-- Add validated transactional RPC for updating unlocked assumptions and unrecorded weeks
create or replace function public.update_cycle_assumptions_and_weeks(
  p_cycle_id uuid,
  p_premium integer default null,
  p_opening integer default null,
  p_cap integer default null,
  p_buffer integer default null,
  p_due_date date default null,
  p_weeks jsonb default null
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_cycle public.protection_cycles%rowtype;
  v_rec_count integer;
  v_idx integer := 0;
  v_item jsonb;
begin
  if v_user_id is null then
    raise exception 'UNAUTHORIZED' using errcode = '42501';
  end if;

  select * into v_cycle
  from public.protection_cycles
  where id = p_cycle_id and user_id = v_user_id
  for update;

  if not found then
    raise exception 'CYCLE_NOT_FOUND' using errcode = 'P0002';
  end if;

  select count(*) into v_rec_count
  from public.contribution_records
  where cycle_id = p_cycle_id;

  if (
    p_premium is not null or
    p_opening is not null or
    p_cap is not null or
    p_buffer is not null
  ) and v_rec_count > 0 then
    raise exception 'ASSUMPTIONS_LOCKED' using errcode = 'P0001';
  end if;

  update public.protection_cycles
  set
    premium_target_inr = coalesce(p_premium, premium_target_inr),
    opening_reserve_inr = coalesce(p_opening, opening_reserve_inr),
    surplus_cap_pct = coalesce(p_cap, surplus_cap_pct),
    weekly_buffer_inr = coalesce(p_buffer, weekly_buffer_inr),
    due_date = coalesce(p_due_date, due_date),
    updated_at = now()
  where id = p_cycle_id and user_id = v_user_id;

  if p_weeks is not null then
    for v_item in select * from jsonb_array_elements(p_weeks)
    loop
      v_idx := v_idx + 1;
      -- Never allow mutating already-recorded weeks
      if v_idx > v_rec_count then
        update public.cycle_weeks
        set
          net_income_inr = greatest(0, least(1000000, coalesce((v_item->>'income')::integer, net_income_inr))),
          essential_expenses_inr = greatest(0, least(1000000, coalesce((v_item->>'cost')::integer, essential_expenses_inr))),
          updated_at = now()
        where cycle_id = p_cycle_id and week_number = v_idx;
      end if;
    end loop;
  end if;

  return true;
end;
$$;

-- Strict function execution grants (no PUBLIC / anon execution)
revoke all on function public.create_active_cycle(text, text, text, integer, integer, integer, integer, date, jsonb) from public;
grant execute on function public.create_active_cycle(text, text, text, integer, integer, integer, integer, date, jsonb) to authenticated;

revoke all on function public.record_week_contribution(uuid, integer, integer) from public;
grant execute on function public.record_week_contribution(uuid, integer, integer) to authenticated;

revoke all on function public.undo_last_contribution(uuid) from public;
grant execute on function public.undo_last_contribution(uuid) to authenticated;

revoke all on function public.update_cycle_assumptions_and_weeks(uuid, integer, integer, integer, integer, date, jsonb) from public;
grant execute on function public.update_cycle_assumptions_and_weeks(uuid, integer, integer, integer, integer, date, jsonb) to authenticated;
