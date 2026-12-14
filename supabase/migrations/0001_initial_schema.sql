-- Jeevan360 Initial Schema Migration (Supabase PostgreSQL)
-- Enforces Adaptive Protection Engine (APE) affordability guardrails & Row Level Security (RLS).

create extension if not exists "pgcrypto";

-- 1. User Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default 'Rahul Kumar',
  occupation_label text not null default 'Delivery partner',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- 2. Protection Cycles
create table if not exists public.protection_cycles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'Illustrative Monthly Life Policy',
  scenario_key text not null default 'variable'
    check (scenario_key in ('variable', 'shock', 'steady', 'zero', 'custom')),
  premium_target_inr integer not null default 600
    check (premium_target_inr >= 1 and premium_target_inr <= 1000000),
  opening_reserve_inr integer not null default 0
    check (opening_reserve_inr >= 0 and opening_reserve_inr <= 1000000),
  surplus_cap_pct integer not null default 30
    check (surplus_cap_pct >= 0 and surplus_cap_pct <= 100),
  weekly_buffer_inr integer not null default 0
    check (weekly_buffer_inr >= 0 and weekly_buffer_inr <= 1000000),
  total_weeks integer not null default 4
    check (total_weeks >= 1 and total_weeks <= 12),
  due_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_protection_cycles_user_active
  on public.protection_cycles (user_id, is_active);

alter table public.protection_cycles enable row level security;

create policy "Users can manage own cycles"
  on public.protection_cycles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Weekly Income & Essential Expense Estimates
create table if not exists public.cycle_weeks (
  id uuid primary key default gen_random_uuid(),
  cycle_id uuid not null references public.protection_cycles (id) on delete cascade,
  week_number integer not null check (week_number >= 1 and week_number <= 12),
  net_income_inr integer not null default 0
    check (net_income_inr >= 0 and net_income_inr <= 1000000),
  essential_expenses_inr integer not null default 0
    check (essential_expenses_inr >= 0 and essential_expenses_inr <= 1000000),
  updated_at timestamptz not null default now(),
  unique (cycle_id, week_number)
);

alter table public.cycle_weeks enable row level security;

create policy "Users can manage weeks of own cycles"
  on public.cycle_weeks for all
  using (
    exists (
      select 1 from public.protection_cycles c
      where c.id = cycle_weeks.cycle_id and c.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.protection_cycles c
      where c.id = cycle_weeks.cycle_id and c.user_id = auth.uid()
    )
  );

-- 4. Sequential Contribution Records (Immutable except LIFO undo)
create table if not exists public.contribution_records (
  id uuid primary key default gen_random_uuid(),
  cycle_id uuid not null references public.protection_cycles (id) on delete cascade,
  week_number integer not null check (week_number >= 1 and week_number <= 12),
  net_income_inr integer not null check (net_income_inr >= 0 and net_income_inr <= 1000000),
  essential_expenses_inr integer not null check (essential_expenses_inr >= 0 and essential_expenses_inr <= 1000000),
  affordable_limit_inr integer not null check (affordable_limit_inr >= 0 and affordable_limit_inr <= 1000000),
  suggested_amount_inr integer not null check (suggested_amount_inr >= 0 and suggested_amount_inr <= 1000000),
  contribution_inr integer not null
    check (contribution_inr >= 0 and contribution_inr <= affordable_limit_inr),
  reserve_after_inr integer not null check (reserve_after_inr >= 0),
  recorded_at timestamptz not null default now(),
  unique (cycle_id, week_number)
);

alter table public.contribution_records enable row level security;

create policy "Users can manage records of own cycles"
  on public.contribution_records for all
  using (
    exists (
      select 1 from public.protection_cycles c
      where c.id = contribution_records.cycle_id and c.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.protection_cycles c
      where c.id = contribution_records.cycle_id and c.user_id = auth.uid()
    )
  );

-- Auto-create profile when a new Supabase auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, occupation_label)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', 'Jeevan360 Member'),
    coalesce(new.raw_user_meta_data->>'occupation_label', 'Independent earner')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
