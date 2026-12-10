-- Warmail usage stats: handy queries. Paste one into Supabase SQL Editor and Run.

-- 1. Browsers and minutes in use, per day
select date(created_at) as day,
       count(distinct anon_id) as browsers,
       count(*) filter (where event = 'active_minute') as minutes_in_use
from public.usage_events group by 1 order by 1 desc;

-- 2. Average minutes in use per browser (all time)
select round(avg(mins), 1) as avg_minutes, max(mins) as most_minutes
from (select anon_id, count(*) as mins from public.usage_events where event = 'active_minute' group by 1) t;

-- 3. Most used features
select label as feature, count(*) as uses, count(distinct anon_id) as browsers
from public.usage_events where event = 'feature' group by 1 order by 2 desc;

-- 4. Tone: which tone AI drafts used, and switches
select event, label as tone, count(*) from public.usage_events
where event in ('tone_used', 'tone_switch') group by 1, 2 order by 1, 3 desc;

-- 5. How much people change AI drafts before using them
select label as used_via,
       count(*) as drafts,
       round(avg(value)) as avg_pct_changed,
       count(*) filter (where value = 0) as sent_unchanged,
       round(avg(n), 1) as avg_edit_bursts
from public.usage_events where event = 'draft_used' and value is not null
group by 1 order by 2 desc;
