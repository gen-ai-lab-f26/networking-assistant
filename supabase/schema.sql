-- Networking Assistant: synced work for signed-in students.
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- One row per student. The whole saved state (profile + contacts) is one JSON value,
-- the same blob the app keeps in the browser.

create table if not exists public.user_data (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

-- Row Level Security: each signed-in student can read and write only their own row.
-- The publishable key in the app can't see anyone else's data.
alter table public.user_data enable row level security;

drop policy if exists "read own row"   on public.user_data;
drop policy if exists "insert own row" on public.user_data;
drop policy if exists "update own row" on public.user_data;
drop policy if exists "delete own row" on public.user_data;

create policy "read own row"   on public.user_data for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own row" on public.user_data for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own row" on public.user_data for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own row" on public.user_data for delete to authenticated using ((select auth.uid()) = user_id);

-- Signed-out visitors get nothing.
revoke all on public.user_data from anon;
grant select, insert, update, delete on public.user_data to authenticated;
