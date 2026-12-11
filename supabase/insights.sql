-- Warmail manager page, part 2: outcomes, AI cost, Apollo.io lookups, fact checks and feedback.
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- Run usage_stats.sql, tester_limit.sql and admin.sql first.
--
-- Everything here is totals. No email text, no contact names, no notes, and nothing tied to a person.
-- A count of students under 5 is shown as "fewer than 5" (null), so a small number can't point to someone.

-- 1. Server log: one row per AI draft and per Apollo.io lookup, written by our Cloudflare server
--    (worker) with the service key. Nobody can read or write it through the app.
create table if not exists public.server_events (
  id         bigint generated always as identity primary key,
  kind       text not null check (kind in ('draft', 'lookup')),
  ok         boolean not null default true,
  ms         int check (ms is null or ms between 0 and 600000),
  -- drafts
  tokens_in  int,
  tokens_out int,
  cost       numeric(10, 6),
  tries      int,
  -- lookups
  path       text check (path is null or path in ('email', 'person')),
  saved      boolean,          -- answered from a saved lookup: no Apollo.io credit used
  found      boolean,          -- Apollo.io had a work email
  verified   boolean,          -- ...and marked it verified
  firm       text check (firm is null or length(firm) <= 60),   -- the firm looked up, lowercase; never the person
  limited    boolean not null default false,                    -- refused by a daily limit
  created_at timestamptz not null default now()
);
create index if not exists server_events_created_at on public.server_events (created_at);
alter table public.server_events enable row level security;   -- no policies: only the service key writes
revoke all on public.server_events from anon, authenticated;
grant insert on public.server_events to service_role;   -- the Cloudflare worker writes with the service key

-- 2. Fact checks and the free backup AI: new anonymous event names for usage_events.
--    fact_check: label clean/flagged, n = how many flags. check_allow: someone clicked "allow".
--    fact_flag: label = what kind was flagged (name, title, order or word), n = how many. Never the words.
--    local_ai: the app's AI didn't answer, so the free one on the student's computer wrote the draft.
alter table public.usage_events drop constraint if exists usage_events_event_check;
alter table public.usage_events add constraint usage_events_event_check check (event in
  ('visit', 'active_minute', 'feature', 'tab', 'tone_used', 'tone_switch', 'draft_used',
   'fact_check', 'check_allow', 'local_ai', 'fact_flag'));

-- 3. Feedback from the app's Feedback button (it still goes to the Google Form too).
create table if not exists public.feedback (
  id         bigint generated always as identity primary key,
  message    text not null check (length(message) between 1 and 4000),
  created_at timestamptz not null default now()
);
alter table public.feedback enable row level security;
drop policy if exists "anyone can send feedback" on public.feedback;
create policy "anyone can send feedback" on public.feedback for insert to anon, authenticated with check (true);
revoke all on public.feedback from anon, authenticated;
grant insert on public.feedback to anon, authenticated;

-- 4. Counts of 1-4 students come back as null ("fewer than 5").
create or replace function public.hide_small(n bigint)
returns bigint language sql immutable set search_path = '' as $$ select case when n between 1 and 4 then null else n end $$;
revoke all on function public.hide_small(bigint) from public, anon, authenticated;

-- 5. The numbers. Same access rule as admin_stats(): only emails in public.admins.
create or replace function public.admin_insights(days int default 30)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column   -- server_events has a column named "found", which is also a PL/pgSQL variable
declare
  since timestamptz := now() - make_interval(days => greatest(1, least(days, 365)));
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return (
  with
  ud as (select user_id, data from public.user_data),
  c as (select x from ud, jsonb_array_elements(coalesce(ud.data->'contacts', '[]'::jsonb)) as x),
  per_student as (
    select coalesce(jsonb_array_length(data->'contacts'), 0) as n,
           (data->'me'->>'onboarded')::boolean is true as onboarded,
           exists (select 1 from jsonb_array_elements(coalesce(data->'contacts', '[]'::jsonb)) y
                   where y->>'status' <> 'new' or y ? 'draft') as drafted_one,
           exists (select 1 from jsonb_array_elements(coalesce(data->'contacts', '[]'::jsonb)) y
                   where y->>'status' not in ('new', 'drafted')) as sent_one,
           exists (select 1 from jsonb_array_elements(coalesce(data->'contacts', '[]'::jsonb)) y
                   where y->>'status' in ('replied', 'chat_scheduled', 'chatted', 'thanked')) as got_reply
    from ud
  ),
  sent as (select x from c where x->>'status' not in ('new', 'drafted')),
  d as (select * from public.server_events where kind = 'draft' and created_at >= since),
  l as (select * from public.server_events where kind = 'lookup' and created_at >= since),
  fc as (select * from public.usage_events where event in ('fact_check', 'check_allow', 'local_ai', 'fact_flag') and created_at >= since),
  small as (select 5 as k)
  select jsonb_build_object(
    'since', since,
    -- Outcomes (all time: saved work has no date per step except the stamps below)
    'funnel', jsonb_build_object(
      'signed_up',     (select count(*) from auth.users),
      'saved_work',    (select public.hide_small(count(*)) from ud),
      'finished_setup',(select public.hide_small(count(*) filter (where onboarded)) from per_student),
      'added_contact', (select public.hide_small(count(*) filter (where n > 0)) from per_student),
      'drafted',       (select public.hide_small(count(*) filter (where drafted_one)) from per_student),
      'sent',          (select public.hide_small(count(*) filter (where sent_one)) from per_student),
      'got_reply',     (select public.hide_small(count(*) filter (where got_reply)) from per_student)
    ),
    'contacts', jsonb_build_object(
      'total',   (select count(*) from c),
      'by_status', coalesce((select jsonb_object_agg(s, n) from (
                   select coalesce(x->>'status', 'new') as s, count(*) as n from c group by 1) t), '{}'::jsonb),
      'avg_per_student', (select round(avg(n), 1) from per_student where n > 0),
      'with_email', (select count(*) from c where coalesce(x->>'email', '') <> ''),
      'email_from_apollo', (select count(*) from c where x->>'email_source' = 'apollo')
    ),
    'emails_sent', (select count(*) from sent),
    'replies', (select count(*) from sent where x->>'status' in ('replied', 'chat_scheduled', 'chatted', 'thanked')),
    'reply_rate', (select case when count(*) = 0 then null else round(100.0 * count(*) filter (
                     where x->>'status' in ('replied', 'chat_scheduled', 'chatted', 'thanked')) / count(*)) end from sent),
    'chats', (select count(*) from c where x->>'status' in ('chatted', 'thanked')),
    'followed_up', (select count(*) from sent where x ? 'followed_up_at'),
    'sent_in_period', (select count(*) from c where nullif(x->>'sent_at', '')::timestamptz >= since),
    'replies_in_period', (select count(*) from c where nullif(x->>'replied_at', '')::timestamptz >= since),
    'custom_fields', coalesce((select jsonb_agg(jsonb_build_object('field', f, 'students', n) order by n desc) from (
        select lower(f) as f, count(*) as n from ud, jsonb_array_elements_text(coalesce(data->'me'->'custom_fields', '[]'::jsonb)) f
        group by 1 having count(*) >= (select k from small)) t), '[]'::jsonb),
    -- Retention, from sign-in records
    'retention', jsonb_build_object(
      'came_back_after_1_day', (select public.hide_small(count(*)) from auth.users where last_sign_in_at > created_at + interval '1 day'),
      'came_back_after_7_days', (select public.hide_small(count(*)) from auth.users where last_sign_in_at > created_at + interval '7 days'),
      'active_last_7_days', (select public.hide_small(count(*)) from auth.users where last_sign_in_at >= now() - interval '7 days'),
      'weekly_signups', coalesce((select jsonb_agg(jsonb_build_object('week', w, 'signups', n) order by w) from (
          select date(date_trunc('week', created_at)) as w, count(*) as n from auth.users where created_at >= since group by 1) t), '[]'::jsonb)
    ),
    -- AI drafts (OpenRouter), from our server's log
    'ai', jsonb_build_object(
      'drafts', (select count(*) from d where ok),
      'failed', (select count(*) from d where not ok and not limited),
      'retried', (select count(*) from d where tries > 1),
      'limited', (select count(*) from d where limited),
      'cost', (select round(coalesce(sum(cost), 0), 4) from d),
      'avg_cost', (select round(avg(cost), 5) from d where ok),
      'avg_seconds', (select round(avg(ms) / 1000.0, 1) from d where ok),
      'avg_tokens', (select round(avg(tokens_in + tokens_out)) from d where ok),
      'local_ai', (select count(*) from fc where event = 'local_ai'),
      'daily', coalesce((select jsonb_agg(jsonb_build_object('day', day, 'drafts', n, 'cost', cost) order by day) from (
          select date(created_at) as day, count(*) as n, round(sum(cost), 4) as cost from d where ok group by 1) t), '[]'::jsonb)
    ),
    -- Apollo.io lookups, from our server's log
    'lookups', jsonb_build_object(
      'total', (select count(*) from l where not limited),
      'saved', (select count(*) from l where saved),
      'credits', (select count(*) from l where not saved and not limited and ok),
      'found', (select count(*) from l where found),
      'verified', (select count(*) from l where verified),
      'limited', (select count(*) from l where limited),
      'failed', (select count(*) from l where not ok and not limited),
      'by_path', coalesce((select jsonb_object_agg(path, n) from (
          select path, count(*) as n from l where path is not null group by 1) t), '{}'::jsonb),
      'top_firms', coalesce((select jsonb_agg(jsonb_build_object('firm', firm, 'lookups', n) order by n desc) from (
          select firm, count(*) as n from l where firm is not null and firm <> '' group by 1
          having count(*) >= (select k from small) order by 2 desc limit 15) t), '[]'::jsonb),
      'daily', coalesce((select jsonb_agg(jsonb_build_object('day', day, 'credits', cr, 'saved', sv) order by day) from (
          select date(created_at) as day, count(*) filter (where not saved and not limited and ok) as cr,
                 count(*) filter (where saved) as sv from l group by 1) t), '[]'::jsonb)
    ),
    -- Fact check, from anonymous usage stats
    'fact_check', jsonb_build_object(
      'drafts_checked', (select count(*) from fc where event = 'fact_check'),
      'clean', (select count(*) from fc where event = 'fact_check' and label = 'clean'),
      'flagged', (select count(*) from fc where event = 'fact_check' and label = 'flagged'),
      'flags', (select coalesce(sum(n), 0) from fc where event = 'fact_check'),
      'allowed', (select count(*) from fc where event = 'check_allow')
    ),
    -- Feedback (newest 30)
    'feedback', coalesce((select jsonb_agg(jsonb_build_object('at', created_at, 'message', message) order by created_at desc) from (
        select * from public.feedback order by created_at desc limit 30) t), '[]'::jsonb),
    -- Follow-ups: emails marked sent over a week ago, and whether the student followed up.
    'followups', jsonb_build_object(
      'due',    (select count(*) from c where nullif(x->>'sent_at', '')::timestamptz < now() - interval '7 days'),
      'done',   (select count(*) from c where x ? 'followed_up_at'),
      'missed', (select count(*) from c where x->>'status' = 'sent' and not x ? 'followed_up_at'
                   and nullif(x->>'sent_at', '')::timestamptz < now() - interval '7 days')
    ),
    -- How contacts were added: form, link, paste, csv or sample. Older contacts have no mark ("before tracking").
    'added_via', coalesce((select jsonb_object_agg(v, n) from (
        select coalesce(nullif(x->>'added_via', ''), 'before tracking') as v, count(*) as n from c group by 1) t), '{}'::jsonb),
    -- Activation: students who marked an email sent within 7 days of signing up.
    'activated_in_week', (select public.hide_small(count(*)) from auth.users u join ud on ud.user_id = u.id
        where exists (select 1 from jsonb_array_elements(coalesce(ud.data->'contacts', '[]'::jsonb)) y
                      where nullif(y->>'sent_at', '')::timestamptz <= u.created_at + interval '7 days')),
    -- The last 30 days, whatever the page's date filter: for cost per student per month.
    'month', jsonb_build_object(
      'ai_cost', (select round(coalesce(sum(cost), 0), 4) from public.server_events
                  where kind = 'draft' and created_at >= now() - interval '30 days'),
      'drafts',  (select count(*) from public.server_events where kind = 'draft' and ok and created_at >= now() - interval '30 days'),
      'credits', (select count(*) from public.server_events where kind = 'lookup' and ok and not saved and not limited
                  and created_at >= now() - interval '30 days'),
      -- Credits by day for the last 45 days: the page adds them up from the start of Apollo.io's billing cycle.
      'credit_days', coalesce((select jsonb_agg(jsonb_build_object('day', day, 'credits', n) order by day) from (
          select date(created_at) as day, count(*) as n from public.server_events
          where kind = 'lookup' and ok and not saved and not limited and created_at >= now() - interval '45 days' group by 1) t), '[]'::jsonb),
      'active', (select count(*) from auth.users where last_sign_in_at >= now() - interval '30 days')
    ),
    -- What the fact check flagged, by kind, in the date range.
    'fact_flags', coalesce((select jsonb_object_agg(label, n) from (
        select label, sum(n) as n from fc where event = 'fact_flag' and label is not null group by 1) t), '{}'::jsonb),
    -- Roles of the people students add, grouped from their titles. Groups with 5 or more contacts.
    'roles', coalesce((select jsonb_agg(jsonb_build_object('role', r, 'contacts', n) order by n desc) from (
        select case
          when p ~ '(managing director|\mmd\M)' then 'Managing director'
          when p ~ '\mpartner\M' then 'Partner'
          when p ~ '(vice president|\mvp\M|\msvp\M|\mevp\M)' then 'Vice president'
          when p ~ '\mdirector\M' then 'Director'
          when p ~ '\mprincipal\M' then 'Principal'
          when p ~ '\massociate\M' then 'Associate'
          when p ~ '\manalyst\M' then 'Analyst'
          when p ~ '\mconsultant\M' then 'Consultant'
          when p ~ '(recruit|talent)' then 'Recruiter'
          when p ~ '\mintern(ship)?\M' then 'Intern'
          when p ~ '(founder|\mceo\M|\mcfo\M|\mcoo\M|\mchief\M|president)' then 'Founder or executive'
          when p ~ '(engineer|developer)' then 'Engineer'
          when p ~ '\mmanager\M' then 'Manager'
          else 'Other' end as r, count(*) as n
        from (select lower(x->>'position') as p from c where coalesce(x->>'position', '') <> '') t0
        group by 1 having count(*) >= (select k from small)) t), '[]'::jsonb),
    -- Feedback themes, from words in each message. One message can fit more than one theme.
    'feedback_themes', coalesce((select jsonb_agg(jsonb_build_object('theme', theme, 'messages', n) order by n desc) from (
        select theme, count(*) as n from public.feedback f, lateral (values
          ('Bugs', lower(f.message) ~ '(bug|error|broken|crash|not work|doesn.t work|didn.t work|stuck|glitch)'),
          ('Drafts', lower(f.message) ~ '(draft|\mtone|writ|subject line|wording)'),
          ('Finding emails', lower(f.message) ~ '(apollo|lookup|look up|find (an |the |their )?email|email address)'),
          ('Sign-in', lower(f.message) ~ '(sign in|sign-in|login|log in|account|password)'),
          ('Speed', lower(f.message) ~ '(slow|speed|loading|takes (too )?long|\mlag)'),
          ('Design and clarity', lower(f.message) ~ '(design|layout|color|colour|confus|unclear|hard to|button|font)'),
          ('Ideas', lower(f.message) ~ '(wish|would be (nice|great|cool)|feature|could you|you should|please add|add a|idea)')
        ) th(theme, hit) where hit group by 1) t), '[]'::jsonb),
    -- Server health by day: everything our server logged (drafts and lookups), failures and limit hits.
    'health', coalesce((select jsonb_agg(jsonb_build_object('day', day, 'requests', n, 'failed', bad, 'limited', lim) order by day) from (
        select date(created_at) as day, count(*) as n, count(*) filter (where not ok and not limited) as bad,
               count(*) filter (where limited) as lim
        from public.server_events where created_at >= since group by 1) t), '[]'::jsonb),
    'feedback_total', (select count(*) from public.feedback)
  ));
end $$;
revoke all on function public.admin_insights(int) from public, anon;
grant execute on function public.admin_insights(int) to authenticated;
