-- Run this ONCE in Supabase -> SQL Editor -> New query, if your table already exists.
-- Adds the optional "Mobile Number" column. Existing records keep working (their number is just empty).
alter table public.travel_records
  add column if not exists mobile_number text not null default ''
  check (char_length(mobile_number) <= 20);
