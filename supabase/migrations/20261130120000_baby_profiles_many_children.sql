-- Many children on one account.
--
-- An account could already hold several baby_profiles rows, but the app only
-- ever used the primary one. Now a parent can keep each of their children, and
-- a grandparent, aunt or friend can make a book for a child who is not theirs
-- (often as a gift). Every tracker (milestones, firsts, vaccines, shopping) is
-- already stored per child; this adds the child to the baby-book tables that
-- were still per account, and attaches existing rows to the primary child.
--
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- Who the child is to the account holder, and the colour that marks them
-- ---------------------------------------------------------------------------

alter table public.baby_profiles
  add column if not exists relation text not null default 'mine',
  add column if not exists accent text not null default 'peach';

alter table public.baby_profiles drop constraint if exists baby_profiles_relation_check;
alter table public.baby_profiles
  add constraint baby_profiles_relation_check
  check (relation in ('mine', 'grandchild', 'niece_nephew', 'friend', 'other'));

alter table public.baby_profiles drop constraint if exists baby_profiles_accent_check;
alter table public.baby_profiles
  add constraint baby_profiles_accent_check
  check (accent in ('peach', 'mint', 'rose', 'lavender', 'baby-blue', 'gold'));

-- New and edited names only; older rows are left as they are.
alter table public.baby_profiles drop constraint if exists baby_profiles_name_length;
alter table public.baby_profiles
  add constraint baby_profiles_name_length
  check (char_length(btrim(name)) between 1 and 60) not valid;

create index if not exists baby_profiles_user_created_idx
  on public.baby_profiles (user_id, created_at);

-- At most 12 children on one account.
create or replace function public.baby_profiles_enforce_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.baby_profiles where user_id = new.user_id) >= 12 then
    raise exception 'An account can keep up to 12 children'
      using errcode = 'P0001', hint = 'child_limit';
  end if;
  return new;
end;
$$;

drop trigger if exists baby_profiles_enforce_limit on public.baby_profiles;
create trigger baby_profiles_enforce_limit
  before insert on public.baby_profiles
  for each row execute function public.baby_profiles_enforce_limit();

-- ---------------------------------------------------------------------------
-- Baby-book rows belong to a child
-- ---------------------------------------------------------------------------

alter table public.book_ideas
  add column if not exists baby_profile_id uuid references public.baby_profiles (id) on delete cascade;

create index if not exists book_ideas_baby_idx on public.book_ideas (baby_profile_id);

-- Rows made before this belong to the account's primary child.
update public.book_ideas t
set baby_profile_id = p.id
from public.baby_profiles p
where t.baby_profile_id is null and p.user_id = t.user_id and p.is_primary;

update public.album_photos t
set baby_profile_id = p.id
from public.baby_profiles p
where t.baby_profile_id is null and p.user_id = t.user_id and p.is_primary;

update public.baby_stories t
set baby_profile_id = p.id
from public.baby_profiles p
where t.baby_profile_id is null and p.user_id = t.user_id and p.is_primary;

update public.voice_notes t
set baby_profile_id = p.id
from public.baby_profiles p
where t.baby_profile_id is null and p.user_id = t.user_id and p.is_primary;

update public.time_capsules t
set baby_profile_id = p.id
from public.baby_profiles p
where t.baby_profile_id is null and p.user_id = t.user_id and p.is_primary;

-- One saved idea per concept per child (it was per account).
alter table public.book_ideas drop constraint if exists book_ideas_user_id_concept_id_key;
create unique index if not exists book_ideas_child_concept_key
  on public.book_ideas (user_id, baby_profile_id, concept_id) nulls not distinct;

-- Removing a child removes their photos, stories and voice notes with them,
-- the same as their milestones, firsts and vaccines already are.
alter table public.album_photos drop constraint if exists album_photos_baby_profile_id_fkey;
alter table public.album_photos
  add constraint album_photos_baby_profile_id_fkey
  foreign key (baby_profile_id) references public.baby_profiles (id) on delete cascade;

alter table public.baby_stories drop constraint if exists baby_stories_baby_profile_id_fkey;
alter table public.baby_stories
  add constraint baby_stories_baby_profile_id_fkey
  foreign key (baby_profile_id) references public.baby_profiles (id) on delete cascade;

alter table public.voice_notes drop constraint if exists voice_notes_baby_profile_id_fkey;
alter table public.voice_notes
  add constraint voice_notes_baby_profile_id_fkey
  foreign key (baby_profile_id) references public.baby_profiles (id) on delete cascade;

-- ---------------------------------------------------------------------------
-- Remove a child. Keeps at least one, and passes "primary" on if needed.
-- Returns the id of the account's primary child afterwards.
-- ---------------------------------------------------------------------------

create or replace function public.remove_baby_profile(p_baby_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_was_primary boolean;
  v_primary uuid;
begin
  if v_user is null then
    raise exception 'sign in required';
  end if;

  select is_primary into v_was_primary
  from public.baby_profiles
  where id = p_baby_id and user_id = v_user;
  if not found then
    raise exception 'child not found';
  end if;

  if (select count(*) from public.baby_profiles where user_id = v_user) <= 1 then
    raise exception 'An account keeps at least one child'
      using errcode = 'P0001', hint = 'last_child';
  end if;

  delete from public.baby_profiles where id = p_baby_id and user_id = v_user;

  if v_was_primary then
    select id into v_primary
    from public.baby_profiles
    where user_id = v_user
    order by created_at
    limit 1;
    update public.baby_profiles set is_primary = true, updated_at = now() where id = v_primary;
  else
    select id into v_primary
    from public.baby_profiles
    where user_id = v_user and is_primary;
  end if;

  return v_primary;
end;
$$;

revoke all on function public.remove_baby_profile(uuid) from public;
grant execute on function public.remove_baby_profile(uuid) to authenticated;
