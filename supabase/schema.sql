-- =====================================================================
-- My Travel Manager - Supabase schema
-- Run this whole script once in: Supabase Dashboard -> SQL Editor -> New query
-- =====================================================================

-- 1. Table -------------------------------------------------------------
create table if not exists public.travel_records (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name          text not null check (char_length(btrim(name)) between 1 and 120),
  going_date    date not null,
  staying_days  integer not null check (staying_days > 0 and staying_days <= 3650),
  coming_date   date not null,
  flight_name   text not null check (char_length(btrim(flight_name)) between 1 and 120),
  mobile_number text not null default '' check (char_length(mobile_number) <= 20),
  from_airport  text not null default '' check (char_length(from_airport) <= 120),
  to_airport    text not null default '' check (char_length(to_airport) <= 120),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint coming_after_going check (coming_date > going_date)
);

-- 2. Indexes -----------------------------------------------------------
create index if not exists travel_records_user_going_idx
  on public.travel_records (user_id, going_date desc);
create index if not exists travel_records_user_name_idx
  on public.travel_records (user_id, lower(name));

-- 3. updated_at trigger ------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists travel_records_set_updated_at on public.travel_records;
create trigger travel_records_set_updated_at
  before update on public.travel_records
  for each row execute function public.set_updated_at();

-- 4. Row Level Security ------------------------------------------------
alter table public.travel_records enable row level security;
alter table public.travel_records force row level security;

drop policy if exists "owner can select" on public.travel_records;
drop policy if exists "owner can insert" on public.travel_records;
drop policy if exists "owner can update" on public.travel_records;
drop policy if exists "owner can delete" on public.travel_records;

create policy "owner can select" on public.travel_records
  for select to authenticated
  using (user_id = auth.uid());

create policy "owner can insert" on public.travel_records
  for insert to authenticated
  with check (user_id = auth.uid());

create policy "owner can update" on public.travel_records
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "owner can delete" on public.travel_records
  for delete to authenticated
  using (user_id = auth.uid());

-- Anonymous (not logged in) visitors get no access at all.
revoke all on public.travel_records from anon;
grant select, insert, update, delete on public.travel_records to authenticated;

-- 5. Single-admin hardening --------------------------------------------
-- After creating your ONE admin user, go to
--   Authentication -> Providers -> Email -> turn OFF "Allow new users to sign up"
-- (or Authentication -> Sign In / Providers -> disable "Allow new users to sign up").
-- That guarantees nobody else can register. RLS above also ensures each
-- account can only ever see its own rows.

-- 6. Live updates -------------------------------------------------------
-- Lets every open screen see changes instantly, without refreshing.
do $$
begin
  alter publication supabase_realtime add table public.travel_records;
exception when duplicate_object then null;
end $$;
alter table public.travel_records replica identity full;
