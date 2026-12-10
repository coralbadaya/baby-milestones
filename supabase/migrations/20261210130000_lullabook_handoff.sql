-- Sending the baby book to Lullabook (book.yarntrails.com).
--
-- Yarn Trails saves a snapshot of the year (months, links to the parent's
-- own photos, stories) under a one-time code. Lullabook trades the code for
-- the snapshot once. No login passes between the sites.
--
-- Lullabook's data lives in its own schema, apart from Yarn Trails' tables.
-- The schema is not exposed to the API: both steps go through the two
-- functions below.
--
-- Safe to apply before the code that uses it.

create schema if not exists lullabook;
revoke all on schema lullabook from public, anon, authenticated;

create table if not exists lullabook.handoffs (
  code uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  baby_profile_id uuid references public.baby_profiles (id) on delete set null,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 minutes',
  used_at timestamptz
);

create index if not exists handoffs_user_idx on lullabook.handoffs (user_id, created_at desc);

alter table lullabook.handoffs enable row level security;
-- No policies: only the functions below (as their owner) read or write it.

-- Save a snapshot for the signed-in parent and return its code.
create or replace function public.create_lullabook_handoff(p_baby_profile_id uuid, p_payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_code uuid;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'bad payload' using errcode = '22023';
  end if;
  -- A snapshot holds links, not photos: anything this big is a mistake.
  if pg_column_size(p_payload) > 12 * 1024 * 1024 then
    raise exception 'payload too large' using errcode = '22023';
  end if;
  -- The child, when named, must be one of this parent's.
  if p_baby_profile_id is not null and not exists (
    select 1 from public.baby_profiles bp
    where bp.id = p_baby_profile_id and bp.user_id = v_user
  ) then
    raise exception 'not your child profile' using errcode = '42501';
  end if;

  -- Old snapshots are of no use to anyone: clear this parent's spent ones.
  delete from lullabook.handoffs
  where user_id = v_user and (used_at is not null or expires_at < now());

  insert into lullabook.handoffs (user_id, baby_profile_id, payload)
  values (v_user, p_baby_profile_id, p_payload)
  returning code into v_code;
  return v_code;
end;
$$;

revoke all on function public.create_lullabook_handoff(uuid, jsonb) from public, anon;
grant execute on function public.create_lullabook_handoff(uuid, jsonb) to authenticated;

-- Trade a code for its snapshot, once, within 30 minutes. Anyone holding the
-- code may do so (Lullabook has no Yarn Trails login); null otherwise.
create or replace function public.redeem_lullabook_handoff(p_code uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payload jsonb;
begin
  update lullabook.handoffs
  set used_at = now()
  where code = p_code and used_at is null and expires_at > now()
  returning payload into v_payload;
  return v_payload;
end;
$$;

revoke all on function public.redeem_lullabook_handoff(uuid) from public;
grant execute on function public.redeem_lullabook_handoff(uuid) to anon, authenticated;
