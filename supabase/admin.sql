-- Warmail manager page (docs/app/admin/): who can open it, and the numbers it shows.
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- Run usage_stats.sql and tester_limit.sql first.
--
-- Only the emails in public.admins get any data. Everyone else who signs in gets "not allowed".
-- To add or remove a manager:
--   insert into public.admins (email) values ('someone@nyu.edu');
--   delete from public.admins where email = 'someone@nyu.edu';

create table if not exists public.admins (email text primary key);
alter table public.admins enable row level security;   -- no policies: nobody can read it through the API
revoke all on public.admins from anon, authenticated;
insert into public.admins (email) values ('xf926@nyu.edu'), ('jx2884@stern.nyu.edu')
  on conflict do nothing;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u join public.admins a on lower(a.email) = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null
  )
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Everything the manager page shows, as one JSON value. Totals and averages only,
-- plus the waitlist (people who asked for a spot and chose to leave an email).
create or replace function public.admin_stats(days int default 30)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare since timestamptz := now() - make_interval(days => greatest(1, least(days, 365)));
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'since', since,
    'testers', (select count(*) from auth.users),
    'limit', public.tester_limit(),
    'signed_in_recently', (select count(*) from auth.users where last_sign_in_at >= since),
    'waitlist_total', (select count(*) from public.waitlist),
    'waitlist', coalesce((select jsonb_agg(jsonb_build_object('at', created_at, 'email', email) order by created_at desc)
                          from public.waitlist), '[]'::jsonb),
    'browsers', (select count(distinct anon_id) from public.usage_events where created_at >= since),
    'minutes', (select count(*) from public.usage_events where event = 'active_minute' and created_at >= since),
    'avg_minutes_per_browser', (select round(avg(m), 1) from (
        select count(*) m from public.usage_events where event = 'active_minute' and created_at >= since group by anon_id) t),
    'daily', coalesce((select jsonb_agg(d order by d->>'day' desc) from (
        select jsonb_build_object('day', date(created_at), 'browsers', count(distinct anon_id),
               'minutes', count(*) filter (where event = 'active_minute')) d
        from public.usage_events where created_at >= since group by date(created_at)) t), '[]'::jsonb),
    'features', coalesce((select jsonb_agg(f order by (f->>'uses')::int desc) from (
        select jsonb_build_object('feature', label, 'uses', count(*), 'browsers', count(distinct anon_id)) f
        from public.usage_events where event = 'feature' and created_at >= since group by label) t), '[]'::jsonb),
    'tabs', coalesce((select jsonb_agg(f order by (f->>'uses')::int desc) from (
        select jsonb_build_object('tab', label, 'uses', count(*)) f
        from public.usage_events where event = 'tab' and created_at >= since group by label) t), '[]'::jsonb),
    'tones', coalesce((select jsonb_agg(f order by (f->>'drafts')::int desc) from (
        select jsonb_build_object('tone', label,
               'drafts', count(*) filter (where event = 'tone_used'),
               'switched_to', count(*) filter (where event = 'tone_switch')) f
        from public.usage_events where event in ('tone_used', 'tone_switch') and created_at >= since group by label) t), '[]'::jsonb),
    'drafts', coalesce((select jsonb_agg(f order by (f->>'drafts')::int desc) from (
        select jsonb_build_object('via', label, 'drafts', count(*),
               'avg_pct_changed', round(avg(value)),
               'unchanged', count(*) filter (where value = 0),
               'avg_edits', round(avg(n), 1)) f
        from public.usage_events where event = 'draft_used' and created_at >= since group by label) t), '[]'::jsonb)
  );
end $$;
revoke all on function public.admin_stats(int) from public, anon;
grant execute on function public.admin_stats(int) to authenticated;
