-- Daily album counts for the hits sheet. Counts only: no book body,
-- no child name, no account id. The service role calls it; nobody else can.

create or replace function public.insights_lullabook_daily(p_from date, p_to date)
returns table (
  day date,
  created bigint,
  updated bigint,
  deleted bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  with days as (
    select pg_catalog.generate_series(p_from, p_to, interval '1 day')::date as day
  ),
  created as (
    select (updated_at at time zone 'utc')::date as day, count(*) as n
    from lullabook.documents
    where kind = 'book'
      and rev = 1
      and updated_at >= p_from::timestamptz
      and updated_at < (p_to + 1)::timestamptz
    group by 1
  ),
  updated as (
    select (updated_at at time zone 'utc')::date as day, count(*) as n
    from lullabook.documents
    where kind = 'book'
      and rev > 1
      and updated_at >= p_from::timestamptz
      and updated_at < (p_to + 1)::timestamptz
    group by 1
  ),
  deleted as (
    select (removed_at at time zone 'utc')::date as day, count(*) as n
    from lullabook.removals
    where kind = 'book'
      and removed_at >= p_from::timestamptz
      and removed_at < (p_to + 1)::timestamptz
    group by 1
  )
  select
    d.day,
    coalesce(c.n, 0),
    coalesce(u.n, 0),
    coalesce(r.n, 0)
  from days d
  left join created c on c.day = d.day
  left join updated u on u.day = d.day
  left join deleted r on r.day = d.day
  order by d.day;
$$;

revoke all on function public.insights_lullabook_daily(date, date) from public, anon, authenticated;
grant execute on function public.insights_lullabook_daily(date, date) to service_role;
