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

-- Signed-out visitors get nothing. Signed-in students get only the four row-level actions
-- (Supabase's defaults also include TRUNCATE, which skips row rules, so we remove everything first).
revoke all on public.user_data from anon, authenticated;
grant select, insert, update, delete on public.user_data to authenticated;

-- If "Enable RLS on new tables automatically" was ticked when the project was made, Supabase adds a
-- helper function that anyone could call through the API. Only the database itself needs it.
do $$ begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;
