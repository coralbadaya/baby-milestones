-- Staff Insights: community engagement from first-party analytics events.
-- Likes (`community_reaction`), comments (`community_comment`) and shares
-- (`content_shared` with a community `tab`) per item, plus shares by channel.
-- Reads analytics_events only; no table or policy changes.

create or replace function public.analytics_community(p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  totals jsonb;
  channels jsonb;
  items jsonb;
begin
  if not public.is_staff() then
    raise exception 'not allowed';
  end if;

  with events as (
    select
      event_name,
      coalesce(props->>'tab', '') as tab,
      coalesce(props->>'item', '') as item,
      coalesce(props->>'feature', '') as feature
    from public.analytics_events
    where occurred_at >= p_from::timestamptz
      and occurred_at < (p_to + 1)::timestamptz
      and public.analytics_is_public_user(user_id)
      and (
        event_name in ('community_reaction', 'community_comment')
        or (event_name = 'content_shared' and props->>'tab' in ('feed', 'recipes', 'tips'))
      )
  )
  select
    jsonb_build_object(
      'reactions', count(*) filter (where event_name = 'community_reaction'),
      'comments', count(*) filter (where event_name = 'community_comment'),
      'shares', count(*) filter (where event_name = 'content_shared')
    ),
    coalesce((
      select jsonb_agg(row_to_json(c))
      from (
        select feature as channel, count(*) as shares
        from events
        where event_name = 'content_shared'
        group by 1
        order by shares desc
      ) c
    ), '[]'::jsonb),
    coalesce((
      select jsonb_agg(row_to_json(i))
      from (
        select
          tab,
          item,
          count(*) filter (where event_name = 'community_reaction') as reactions,
          count(*) filter (where event_name = 'community_comment') as comments,
          count(*) filter (where event_name = 'content_shared') as shares,
          count(*) as total
        from events
        where item <> ''
        group by 1, 2
        order by total desc
        limit 20
      ) i
    ), '[]'::jsonb)
  into totals, channels, items
  from events;

  return jsonb_build_object('totals', totals, 'share_channels', channels, 'items', items);
end;
$$;

revoke all on function public.analytics_community(date, date) from public, anon;
grant execute on function public.analytics_community(date, date) to authenticated;
