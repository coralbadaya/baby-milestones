-- One account, two sites: each site keeps its own list of users and where they came from.
--
-- The login (auth.users) is shared by Yarn Trails and Lullabook
-- (book.yarntrails.com). Being a user of one site and being a user of the
-- other are separate facts:
--
--   public.profiles     Yarn Trails' users   (created_on, came_from, came_via, joined_at)
--   lullabook.members   Lullabook's users    (came_from, came_via, joined_at, last_seen_at)
--
-- came_from is the site the account was made on ('yarntrails' or 'lullabook').
-- It is copied from the sign-up once, by the database, into columns a user
-- cannot change. came_via is the way in, from a fixed list. Both are written
-- on first arrival and never overwritten.
--
-- A Yarn Trails user becomes a Lullabook user the first time they open
-- Lullabook (lullabook_register). An account made at Lullabook becomes a Yarn
-- Trails user the first time it opens Yarn Trails (yarntrails_mark_joined).
--
-- Also closes a gap: a signed-in user could change `role` on their own profile.
--
-- Safe to apply before the code that uses it.

-- ---------------------------------------------------------------------------
-- Yarn Trails' users: where the account was made, and how they arrived
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column if not exists created_on text,
  add column if not exists came_from text,
  add column if not exists came_via text,
  add column if not exists joined_at timestamptz;

-- Everyone here today signed up at Yarn Trails.
update public.profiles
set created_on = 'yarntrails',
    came_from = 'yarntrails',
    came_via = 'existing',
    joined_at = created_at
where created_on is null;

alter table public.profiles
  alter column created_on set default 'yarntrails',
  alter column created_on set not null,
  alter column came_from set default 'yarntrails',
  alter column came_from set not null;

alter table public.profiles drop constraint if exists profiles_created_on_check;
alter table public.profiles
  add constraint profiles_created_on_check check (created_on in ('yarntrails', 'lullabook'));

alter table public.profiles drop constraint if exists profiles_came_from_check;
alter table public.profiles
  add constraint profiles_came_from_check check (came_from in ('yarntrails', 'lullabook'));

alter table public.profiles drop constraint if exists profiles_came_via_check;
alter table public.profiles
  add constraint profiles_came_via_check
  check (came_via is null or came_via in ('signup', 'lullabook_link', 'direct', 'existing'));

comment on column public.profiles.created_on is 'The site the account was made on. Set once at sign-up.';
comment on column public.profiles.came_from is 'The site this Yarn Trails user came from. Set once.';
comment on column public.profiles.came_via is 'The way in to Yarn Trails: signup, lullabook_link, direct, existing. Set once.';
comment on column public.profiles.joined_at is 'First use of Yarn Trails. Null for an account made at Lullabook that has not opened Yarn Trails.';

-- ---------------------------------------------------------------------------
-- Columns a user may not change on their own profile
-- ---------------------------------------------------------------------------
-- The "profiles_update_own" policy lets a user update their own row, and a
-- policy cannot single out columns. Without this, `role` could be set to
-- 'admin' by its owner. Admins, the service role and the database's own
-- functions (which run as their owner) are not held back.

create or replace function public.profiles_keep_protected()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user not in ('authenticated', 'anon') or public.is_admin() then
    return new;
  end if;
  new.role := old.role;
  new.created_on := old.created_on;
  new.came_from := old.came_from;
  new.came_via := old.came_via;
  new.joined_at := old.joined_at;
  new.created_at := old.created_at;
  return new;
end;
$$;

drop trigger if exists profiles_keep_protected on public.profiles;
create trigger profiles_keep_protected
  before update on public.profiles
  for each row execute function public.profiles_keep_protected();

-- ---------------------------------------------------------------------------
-- Sign-up: remember the site the account was made on
-- ---------------------------------------------------------------------------
-- As before (20260905130000_user_tracking.sql), plus the source columns. The
-- sign-up form says which site it is (`signup_app`) and how the visitor got
-- there (`signup_via`). Anything unexpected counts as a plain Yarn Trails sign-up.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_app text := coalesce(new.raw_user_meta_data->>'signup_app', 'yarntrails');
  v_via text := new.raw_user_meta_data->>'signup_via';
begin
  if v_app not in ('yarntrails', 'lullabook') then
    v_app := 'yarntrails';
  end if;

  if v_app = 'yarntrails' then
    if v_via is null or v_via not in ('signup', 'lullabook_link') then
      v_via := 'signup';
    end if;
  else
    -- Made at Lullabook: not a Yarn Trails user until they open Yarn Trails.
    v_via := null;
  end if;

  insert into public.profiles (id, display_name, created_on, came_from, came_via, joined_at)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    v_app,
    v_app,
    v_via,
    case when v_app = 'yarntrails' then now() end
  );

  insert into public.memberships (user_id, plan, status, source)
  values (new.id, 'free', 'free', null);

  insert into public.usage_entitlements (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  insert into public.baby_profiles (user_id, name, is_primary)
  values (new.id, 'Baby', true);

  return new;
end;
$$;

-- An account made at Lullabook opens Yarn Trails for the first time.
create or replace function public.yarntrails_mark_joined(p_via text default 'direct')
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_joined timestamptz;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  update public.profiles
  set joined_at = now(),
      came_via = case when p_via in ('lullabook_link', 'direct') then p_via else 'direct' end,
      updated_at = now()
  where id = v_user and joined_at is null;

  select p.joined_at into v_joined from public.profiles p where p.id = v_user;
  return v_joined;
end;
$$;

revoke all on function public.yarntrails_mark_joined(text) from public, anon;
grant execute on function public.yarntrails_mark_joined(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Lullabook's users
-- ---------------------------------------------------------------------------
-- In Lullabook's own schema (see 20261210130000_lullabook_handoff.sql), which
-- is not exposed to the API: the functions below are the only way in.

create schema if not exists lullabook;
revoke all on schema lullabook from public, anon, authenticated;

create table if not exists lullabook.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  relation text,
  came_from text not null check (came_from in ('yarntrails', 'lullabook')),
  came_via text not null check (
    came_via in ('baby_book_print', 'continue_with_yarn_trails', 'shared_sign_in', 'signup', 'sign_in', 'device_profile')
  ),
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create index if not exists members_joined_idx on lullabook.members (joined_at desc);

alter table lullabook.members enable row level security;
-- No policies: only the functions below (as their owner) read or write it.

create or replace function lullabook.member_json(m lullabook.members)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'user_id', m.user_id,
    'display_name', m.display_name,
    'relation', m.relation,
    'came_from', m.came_from,
    'came_via', m.came_via,
    'joined_at', m.joined_at,
    'last_seen_at', m.last_seen_at,
    -- True only in the answer to the call that added them.
    'is_new', m.joined_at = m.last_seen_at
  );
$$;

-- The signed-in person is using Lullabook: add them to its users the first
-- time, and note the visit every time. The first arrival's came_via stays.
create or replace function public.lullabook_register(
  p_via text default 'sign_in',
  p_display_name text default null,
  p_relation text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_from text;
  v_name text;
  v_via text;
  v_row lullabook.members;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  select p.created_on, p.display_name into v_from, v_name
  from public.profiles p
  where p.id = v_user;

  v_from := coalesce(v_from, 'yarntrails');
  v_via := case
    when p_via in ('baby_book_print', 'continue_with_yarn_trails', 'shared_sign_in', 'signup', 'sign_in', 'device_profile')
      then p_via
    else 'sign_in'
  end;

  insert into lullabook.members (user_id, display_name, relation, came_from, came_via)
  values (
    v_user,
    coalesce(nullif(left(btrim(coalesce(p_display_name, '')), 80), ''), v_name),
    nullif(left(btrim(coalesce(p_relation, '')), 40), ''),
    v_from,
    v_via
  )
  on conflict (user_id) do update set last_seen_at = clock_timestamp()
  returning * into v_row;

  return lullabook.member_json(v_row);
end;
$$;

revoke all on function public.lullabook_register(text, text, text) from public, anon;
grant execute on function public.lullabook_register(text, text, text) to authenticated;

-- The signed-in Lullabook user changes their name or relation there.
create or replace function public.lullabook_update_me(p_display_name text, p_relation text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_row lullabook.members;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  update lullabook.members
  set display_name = coalesce(nullif(left(btrim(coalesce(p_display_name, '')), 80), ''), display_name),
      relation = nullif(left(btrim(coalesce(p_relation, '')), 40), ''),
      last_seen_at = clock_timestamp()
  where user_id = v_user
  returning * into v_row;

  if v_row.user_id is null then
    return null;
  end if;
  return lullabook.member_json(v_row);
end;
$$;

revoke all on function public.lullabook_update_me(text, text) from public, anon;
grant execute on function public.lullabook_update_me(text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Admin: where users came from
-- ---------------------------------------------------------------------------

-- admin_list_users gains columns; PostgreSQL requires drop before replace.
drop function if exists public.admin_list_users();

create or replace function public.admin_list_users()
returns table (
  id uuid,
  display_name text,
  role text,
  created_at timestamptz,
  email text,
  last_sign_in_at timestamptz,
  last_active_at timestamptz,
  sessions_30d bigint,
  created_on text,
  came_from text,
  came_via text,
  joined_at timestamptz,
  lullabook_joined_at timestamptz,
  lullabook_came_via text
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_staff() then
    raise exception 'not allowed';
  end if;

  return query
  select
    p.id,
    p.display_name,
    p.role,
    p.created_at,
    u.email::text,
    u.last_sign_in_at,
    act.last_active_at,
    coalesce(act.sessions_30d, 0)::bigint,
    p.created_on,
    p.came_from,
    p.came_via,
    p.joined_at,
    m.joined_at,
    m.came_via
  from public.profiles p
  left join auth.users u on u.id = p.id
  left join lullabook.members m on m.user_id = p.id
  left join lateral (
    select
      max(e.occurred_at) as last_active_at,
      count(distinct e.session_id) filter (
        where e.occurred_at >= now() - interval '30 days'
      ) as sessions_30d
    from public.analytics_events e
    where e.user_id = p.id
  ) act on true
  order by coalesce(act.last_active_at, p.created_at) desc
  limit 500;
end;
$$;

revoke all on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;

-- Counts for the admin screens: accounts by the site they were made on, users
-- of each site, and the ways in.
create or replace function public.admin_user_sources()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'not allowed';
  end if;

  return jsonb_build_object(
    'accounts', (select count(*)::int from public.profiles),
    'made_at_yarntrails', (select count(*)::int from public.profiles where created_on = 'yarntrails'),
    'made_at_lullabook', (select count(*)::int from public.profiles where created_on = 'lullabook'),
    'yarntrails_users', (select count(*)::int from public.profiles where joined_at is not null),
    'lullabook_users', (select count(*)::int from lullabook.members),
    'lullabook_from_yarntrails', (select count(*)::int from lullabook.members where came_from = 'yarntrails'),
    'yarntrails_from_lullabook', (
      select count(*)::int from public.profiles where created_on = 'lullabook' and joined_at is not null
    ),
    'use_both', (
      select count(*)::int
      from public.profiles p
      join lullabook.members m on m.user_id = p.id
      where p.joined_at is not null
    ),
    'yarntrails_via', coalesce((
      select jsonb_object_agg(via, n)
      from (
        select coalesce(came_via, 'not_yet') as via, count(*)::int as n
        from public.profiles
        group by 1
      ) s
    ), '{}'::jsonb),
    'lullabook_via', coalesce((
      select jsonb_object_agg(came_via, n)
      from (
        select came_via, count(*)::int as n
        from lullabook.members
        group by 1
      ) s
    ), '{}'::jsonb)
  );
end;
$$;

revoke all on function public.admin_user_sources() from public, anon;
grant execute on function public.admin_user_sources() to authenticated;

-- One user's source on each site, for the admin user page.
create or replace function public.admin_user_source(p_user_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'not allowed';
  end if;

  return (
    select jsonb_build_object(
      'created_on', p.created_on,
      'yarntrails', jsonb_build_object(
        'came_from', p.came_from,
        'came_via', p.came_via,
        'joined_at', p.joined_at
      ),
      'lullabook', (
        select jsonb_build_object(
          'came_from', m.came_from,
          'came_via', m.came_via,
          'joined_at', m.joined_at,
          'last_seen_at', m.last_seen_at
        )
        from lullabook.members m
        where m.user_id = p.id
      )
    )
    from public.profiles p
    where p.id = p_user_id
  );
end;
$$;

revoke all on function public.admin_user_source(uuid) from public, anon;
grant execute on function public.admin_user_source(uuid) to authenticated;
