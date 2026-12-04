-- Phase 6: client-site analytics.
-- A site may answer on more than one host (its live domain and its demo address).
alter table public.sites add column if not exists alt_domains text[] not null default '{}';
create unique index if not exists sites_project on public.sites (project_id);
create index if not exists events_site_type_time on public.events (site_id, type, created_at);

-- Every number on a site's analytics page in one round trip. Days are Manila days; a
-- "visitor" is one anonymous person on one day (the hash rotates daily, no cookies).
-- security invoker: the caller's row-level security applies, so only the team can read it.
create or replace function public.site_stats(p_site uuid, p_from date, p_to date)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  with ev as (
    select type, label, path, referrer, device, country, visitor_hash,
           (created_at at time zone 'Asia/Manila')::date as day
    from public.events
    where site_id = p_site
      and created_at >= (p_from::timestamp at time zone 'Asia/Manila')
      and created_at <  ((p_to + 1)::timestamp at time zone 'Asia/Manila')
  ),
  views as (select * from ev where type = 'pageview'),
  acts  as (select * from ev where type <> 'pageview')
  select jsonb_build_object(
    'pageviews', (select count(*) from views),
    'visitors',  (select count(*) from (select distinct day, visitor_hash from views) v),
    'actions',   (select count(*) from acts),
    'daily', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'day', d::date,
               'pageviews', coalesce(x.n, 0),
               'visitors', coalesce(x.people, 0),
               'actions', coalesce(y.n, 0)) order by d), '[]'::jsonb)
      from generate_series(p_from::timestamp, p_to::timestamp, interval '1 day') d
      left join (select day, count(*) n, count(distinct visitor_hash) people from views group by day) x on x.day = d::date
      left join (select day, count(*) n from acts group by day) y on y.day = d::date
    ),
    'pages',     (select coalesce(jsonb_agg(t), '[]'::jsonb) from (select coalesce(path, '/') as label, count(*) as value from views group by 1 order by 2 desc limit 10) t),
    'referrers', (select coalesce(jsonb_agg(t), '[]'::jsonb) from (select coalesce(referrer, 'Direct') as label, count(*) as value from views group by 1 order by 2 desc limit 10) t),
    'devices',   (select coalesce(jsonb_agg(t), '[]'::jsonb) from (select coalesce(device, 'Unknown') as label, count(*) as value from views group by 1 order by 2 desc) t),
    'countries', (select coalesce(jsonb_agg(t), '[]'::jsonb) from (select coalesce(country, 'Unknown') as label, count(*) as value from views group by 1 order by 2 desc limit 8) t),
    'labels',    (select coalesce(jsonb_agg(t), '[]'::jsonb) from (select coalesce(label, type) as label, count(*) as value from acts group by 1 order by 2 desc limit 12) t)
  );
$$;

grant execute on function public.site_stats(uuid, date, date) to authenticated;
