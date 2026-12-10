-- Warmail tester phase: at most 30 accounts.
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- To change the limit later, edit the number in tester_limit() and run this file again.
-- Existing testers can always sign in; only NEW accounts are refused once the limit is reached.
-- Deleting a user in Authentication -> Users frees a spot.

create or replace function public.tester_limit()
returns int language sql immutable set search_path = '' as $$ select 30 $$;

-- How many spots are left. The app calls this to show "N of 30 tester spots left".
-- It returns only a number, never who signed up.
create or replace function public.tester_spots_left()
returns int language sql stable security definer set search_path = '' as $$
  select greatest(0, public.tester_limit() - (select count(*) from auth.users))::int
$$;
revoke all on function public.tester_spots_left() from public;
grant execute on function public.tester_spots_left() to anon, authenticated;

-- The real gate: the database refuses to create account number 31.
-- Supabase then sends the visitor back to the app with "Database error saving new user",
-- and the app shows the "we're full" message.
create or replace function public.enforce_tester_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from auth.users) >= public.tester_limit() then
    raise exception 'tester limit reached';
  end if;
  return new;
end $$;
revoke all on function public.enforce_tester_limit() from public, anon, authenticated;

drop trigger if exists enforce_tester_limit on auth.users;
create trigger enforce_tester_limit
  before insert on auth.users
  for each row execute function public.enforce_tester_limit();

-- Waitlist: people who found the app full and asked for a spot.
-- Anyone can add a row (email is optional); nobody can read the list through the app.
-- See the requests in Table Editor -> waitlist.
create table if not exists public.waitlist (
  id         bigint generated always as identity primary key,
  email      text check (email is null or length(email) <= 200),
  created_at timestamptz not null default now()
);
alter table public.waitlist enable row level security;
drop policy if exists "anyone can join" on public.waitlist;
create policy "anyone can join" on public.waitlist for insert to anon, authenticated with check (true);
revoke all on public.waitlist from anon, authenticated;
grant insert on public.waitlist to anon, authenticated;
