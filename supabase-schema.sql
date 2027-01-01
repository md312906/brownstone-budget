-- Run this entire script in Supabase > SQL Editor > New query.
create table if not exists public.transactions (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check (kind in ('income','expense')), description text not null, amount numeric(12,2) not null check (amount > 0),
 category text default 'Everyday', date date not null default current_date, created_at timestamptz not null default now()
);
create table if not exists public.goals (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 name text not null, target numeric(12,2) not null check (target > 0), saved numeric(12,2) not null default 0 check (saved >= 0),
 due_date date, created_at timestamptz not null default now()
);
create table if not exists public.bills (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 name text not null, amount numeric(12,2) not null check (amount > 0), due_date date not null, paid boolean not null default false,
 created_at timestamptz not null default now()
);
alter table public.transactions enable row level security;
alter table public.goals enable row level security;
alter table public.bills enable row level security;
create policy "Users manage their own transactions" on public.transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage their own goals" on public.goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage their own bills" on public.bills for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
