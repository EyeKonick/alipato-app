-- Security fixes from the run-2 audit.

-- 1. Deactivated members lose their notifications too. Before, only writes checked
--    is_team_member(); reading, deleting and live (Realtime) delivery only checked the recipient.
drop policy if exists own_notifications on public.notifications;
create policy own_notifications on public.notifications for all to authenticated
  using (recipient_id = auth.uid() and public.is_team_member())
  with check (public.is_team_member());

-- 2. site_stats: only signed-in users may call it (it was open to anyone with the public key
--    through Postgres' default grant), and the date range is capped so a caller can't make the
--    database build millions of rows. The app asks for 90 days at most.
create or replace function public.site_stats(p_site uuid, p_from date, p_to date)
returns jsonb
language plpgsql
stable
security invoker
set search_path = public
as $$
begin
  if p_from is null or p_to is null or not isfinite(p_from) or not isfinite(p_to)
     or p_to < p_from or p_to - p_from > 366 then
    raise exception 'site_stats: range must be finite and at most 366 days';
  end if;
  return (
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
    )
  );
end;
$$;

revoke execute on function public.site_stats(uuid, date, date) from public, anon;
grant execute on function public.site_stats(uuid, date, date) to authenticated;

-- 3. Defence in depth: signed-out visitors have no reason to call this helper.
revoke execute on function public.is_team_member() from public, anon;
grant execute on function public.is_team_member() to authenticated;
