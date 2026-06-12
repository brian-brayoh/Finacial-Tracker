-- ============================================
-- FinTrack — Supabase SQL Setup
-- Run this in: Supabase Dashboard → SQL Editor
-- ============================================

-- 1. Income table
create table public.income (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  amount     numeric(12, 2) not null check (amount > 0),
  source     text not null default 'Salary',
  date       date not null,
  created_at timestamptz default now()
);

-- 2. Expenses table
create table public.expenses (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  amount     numeric(12, 2) not null check (amount > 0),
  category   text not null,
  note       text,
  date       date not null,
  created_at timestamptz default now()
);

-- 3. Row Level Security — users only see their own data
alter table public.income  enable row level security;
alter table public.expenses enable row level security;

create policy "Users can manage own income"
  on public.income for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can manage own expenses"
  on public.expenses for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. Indexes for fast queries
create index on public.income  (user_id, date desc);
create index on public.expenses (user_id, date desc);

-- ============================================
-- V2: Budget limits per category
-- ============================================
create table public.budgets (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  category   text not null,
  amount     numeric(12, 2) not null check (amount > 0),
  created_at timestamptz default now(),
  unique(user_id, category)
);

alter table public.budgets enable row level security;

create policy "Users can manage own budgets"
  on public.budgets for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index on public.budgets (user_id);

-- ============================================
-- V2: Recurring transactions
-- ============================================
create table public.recurring (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  type          text not null check (type in ('income', 'expense')),
  amount        numeric(12, 2) not null check (amount > 0),
  category      text,
  source        text,
  note          text,
  frequency     text not null check (frequency in ('weekly', 'monthly', 'yearly')),
  next_date     date not null,
  active        boolean default true,
  created_at    timestamptz default now()
);

alter table public.recurring enable row level security;

create policy "Users can manage own recurring"
  on public.recurring for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index on public.recurring (user_id, next_date);

-- ============================================
-- V2: Recurring transactions
-- ============================================
create table public.recurring (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  type        text not null check (type in ('income', 'expense')),
  name        text not null,
  amount      numeric(12, 2) not null check (amount > 0),
  category    text,
  source      text,
  frequency   text not null check (frequency in ('monthly', 'weekly', 'yearly')),
  day_of_month int check (day_of_month between 1 and 28),
  next_date   date not null,
  active      boolean default true,
  created_at  timestamptz default now()
);

alter table public.recurring enable row level security;

create policy "Users can manage own recurring"
  on public.recurring for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index on public.recurring (user_id, next_date);

-- ============================================
-- V2: Recurring transactions
-- ============================================
create table public.recurring (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  type         text not null check (type in ('income', 'expense')),
  amount       numeric(12, 2) not null check (amount > 0),
  category     text,
  source       text,
  note         text,
  frequency    text not null check (frequency in ('weekly', 'monthly', 'yearly')),
  next_date    date not null,
  active       boolean not null default true,
  created_at   timestamptz default now()
);

alter table public.recurring enable row level security;

create policy "Users can manage own recurring"
  on public.recurring for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index on public.recurring (user_id, next_date);
