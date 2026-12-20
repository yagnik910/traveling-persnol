-- Run this ONCE in Supabase -> SQL Editor -> New query, if your table already exists.
-- It replaces the single "airport_name" column with "from_airport" and "to_airport".
-- Any existing airport_name value is kept as the From airport.
alter table public.travel_records
  add column if not exists from_airport text not null default ''
  check (char_length(from_airport) <= 120);

alter table public.travel_records
  add column if not exists to_airport text not null default ''
  check (char_length(to_airport) <= 120);

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'travel_records' and column_name = 'airport_name'
  ) then
    update public.travel_records set from_airport = airport_name where from_airport = '';
    alter table public.travel_records drop column airport_name;
  end if;
end $$;
