-- A per-user daily cap on the functions that spend money with an AI service:
-- story writing, reading aloud, making a parent's voice, and special pages.
--
-- One row per user, per UTC day, per kind of use. Only the functions write
-- here (through `use_ai_allowance`, as the service role); a parent can read
-- their own rows.

create table if not exists public.ai_usage_daily (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null default ((now() at time zone 'utc')::date),
  kind text not null check (kind in ('story', 'narration', 'voice', 'idea')),
  used integer not null default 0 check (used >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, day, kind)
);

alter table public.ai_usage_daily enable row level security;

drop policy if exists "ai_usage_daily_read_own" on public.ai_usage_daily;
create policy "ai_usage_daily_read_own"
  on public.ai_usage_daily for select
  to authenticated
  using (auth.uid() = user_id);

-- Take `p_amount` from today's allowance if it fits under `p_limit`, in one
-- step, so two calls at once cannot both squeeze through. A negative amount
-- hands some back (a call the AI service failed should not cost the parent).
create or replace function public.use_ai_allowance(
  p_user_id uuid,
  p_kind text,
  p_limit integer,
  p_amount integer default 1
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_day date := (now() at time zone 'utc')::date;
  v_used integer;
begin
  if p_user_id is null or p_kind is null then
    raise exception 'use_ai_allowance needs a user and a kind';
  end if;

  if p_amount <= 0 then
    update public.ai_usage_daily
    set used = greatest(0, used + p_amount), updated_at = now()
    where user_id = p_user_id and day = v_day and kind = p_kind
    returning used into v_used;
    return jsonb_build_object('allowed', true, 'used', coalesce(v_used, 0), 'limit', p_limit);
  end if;

  if p_limit is null or p_amount > p_limit then
    select used into v_used from public.ai_usage_daily
    where user_id = p_user_id and day = v_day and kind = p_kind;
    return jsonb_build_object('allowed', false, 'used', coalesce(v_used, 0), 'limit', coalesce(p_limit, 0));
  end if;

  insert into public.ai_usage_daily as t (user_id, day, kind, used)
  values (p_user_id, v_day, p_kind, p_amount)
  on conflict (user_id, day, kind) do update
    set used = t.used + excluded.used, updated_at = now()
    where t.used + excluded.used <= p_limit
  returning t.used into v_used;

  if v_used is null then
    select used into v_used from public.ai_usage_daily
    where user_id = p_user_id and day = v_day and kind = p_kind;
    return jsonb_build_object('allowed', false, 'used', coalesce(v_used, 0), 'limit', p_limit);
  end if;

  -- Old days are of no use to anyone.
  delete from public.ai_usage_daily where user_id = p_user_id and day < v_day - 60;

  return jsonb_build_object('allowed', true, 'used', v_used, 'limit', p_limit);
end;
$$;

revoke all on function public.use_ai_allowance(uuid, text, integer, integer) from public, anon, authenticated;
grant execute on function public.use_ai_allowance(uuid, text, integer, integer) to service_role;
