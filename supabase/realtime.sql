-- Run this ONCE in Supabase -> SQL Editor if you already created the table earlier.
-- It turns on live updates so every open screen sees changes without refreshing.
do $$
begin
  alter publication supabase_realtime add table public.travel_records;
exception when duplicate_object then null;
end $$;

alter table public.travel_records replica identity full;
