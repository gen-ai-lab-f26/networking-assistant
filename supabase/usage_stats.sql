-- Warmail: anonymous usage stats.
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- The app (docs/app/stats.js) adds rows; nobody can read them through the app.
-- Only fixed event names and short lowercase labels are accepted, so no free text
-- (names, emails, draft text) can be stored. anon_id is a random ID per browser,
-- not linked to the Google account.

create table if not exists public.usage_events (
  id         bigint generated always as identity primary key,
  anon_id    uuid not null,
  event      text not null check (event in
               ('visit', 'active_minute', 'feature', 'tab', 'tone_used', 'tone_switch', 'draft_used')),
  label      text check (label is null or label ~ '^[a-z_]{1,24}$'),
  value      int  check (value is null or value between 0 and 100000),
  n          int  check (n is null or n between 0 and 100000),
  created_at timestamptz not null default now()
);
create index if not exists usage_events_created_at on public.usage_events (created_at);

alter table public.usage_events enable row level security;
drop policy if exists "anyone can add stats" on public.usage_events;
create policy "anyone can add stats" on public.usage_events for insert to anon, authenticated with check (true);
revoke all on public.usage_events from anon, authenticated;
grant insert on public.usage_events to anon, authenticated;

-- Delete stats older than 1 year: run this now and then.
-- delete from public.usage_events where created_at < now() - interval '1 year';
