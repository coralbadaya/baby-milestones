-- Community feed: keep a record of every like and share, and of who wrote each comment.
--
-- Before this, a like only bumped a counter on the post (nobody could tell who,
-- and one person could tap forever), a share was not stored at all, and a
-- comment kept a display name but not the account behind it.
--
-- Likes and shares are written through the functions below, never directly.
-- A signed-in person is recorded by account; a visitor by an anonymous id the
-- browser makes up and keeps (not tied to a person, not a login).

-- ---------------------------------------------------------------------------
-- Likes: one row per person, per post, per kind
-- ---------------------------------------------------------------------------

create table if not exists public.community_memory_reactions (
  id uuid primary key default gen_random_uuid(),
  memory_id uuid not null references public.community_memories (id) on delete cascade,
  reaction text not null check (reaction in ('heart', 'celebrate', 'support')),
  user_id uuid references auth.users (id) on delete cascade,
  visitor_id text,
  created_at timestamptz not null default now(),
  constraint community_memory_reactions_actor check (user_id is not null or visitor_id is not null)
);

create unique index if not exists community_memory_reactions_user_key
  on public.community_memory_reactions (memory_id, reaction, user_id)
  where user_id is not null;

create unique index if not exists community_memory_reactions_visitor_key
  on public.community_memory_reactions (memory_id, reaction, visitor_id)
  where user_id is null;

create index if not exists community_memory_reactions_memory_idx
  on public.community_memory_reactions (memory_id, created_at desc);

alter table public.community_memory_reactions enable row level security;

drop policy if exists "community_memory_reactions_staff_select" on public.community_memory_reactions;

create policy "community_memory_reactions_staff_select"
  on public.community_memory_reactions for select
  to authenticated
  using (public.is_staff());

revoke all on public.community_memory_reactions from anon, authenticated, public;
grant select on public.community_memory_reactions to authenticated;

-- ---------------------------------------------------------------------------
-- Shares: one row per tap on a share control, plus a running total on the post
-- ---------------------------------------------------------------------------

alter table public.community_memories
  add column if not exists share_count integer not null default 0;

create table if not exists public.community_memory_shares (
  id uuid primary key default gen_random_uuid(),
  memory_id uuid not null references public.community_memories (id) on delete cascade,
  channel text not null check (channel in ('native', 'whatsapp', 'x', 'facebook', 'copy')),
  user_id uuid references auth.users (id) on delete set null,
  visitor_id text,
  created_at timestamptz not null default now()
);

create index if not exists community_memory_shares_memory_idx
  on public.community_memory_shares (memory_id, created_at desc);

alter table public.community_memory_shares enable row level security;

drop policy if exists "community_memory_shares_staff_select" on public.community_memory_shares;

create policy "community_memory_shares_staff_select"
  on public.community_memory_shares for select
  to authenticated
  using (public.is_staff());

revoke all on public.community_memory_shares from anon, authenticated, public;
grant select on public.community_memory_shares to authenticated;

-- ---------------------------------------------------------------------------
-- Comments: remember the account that wrote each one
-- ---------------------------------------------------------------------------

alter table public.community_memory_comments
  add column if not exists author_id uuid default auth.uid() references auth.users (id) on delete set null;

create index if not exists community_memory_comments_author_idx
  on public.community_memory_comments (author_id);

-- A comment can only be filed under the account that is writing it.
drop policy if exists "community_memory_comments_authenticated_insert" on public.community_memory_comments;

create policy "community_memory_comments_authenticated_insert"
  on public.community_memory_comments for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and exists (
      select 1 from public.community_memories m
      where m.id = memory_id and m.status = 'published'
    )
  );

-- ---------------------------------------------------------------------------
-- Like or un-like a post. Returns whether the caller now likes it, and the totals.
-- ---------------------------------------------------------------------------

create or replace function public.toggle_community_memory_reaction(
  p_memory_id uuid,
  p_reaction text,
  p_visitor_id text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_visitor text := nullif(left(btrim(coalesce(p_visitor_id, '')), 64), '');
  v_existing uuid;
  v_change integer := 0;
  v_reacted boolean;
  v_reactions jsonb;
begin
  if p_reaction not in ('heart', 'celebrate', 'support') then
    raise exception 'invalid reaction type';
  end if;
  if v_user is null and v_visitor is null then
    raise exception 'visitor id required';
  end if;
  if not exists (
    select 1 from public.community_memories where id = p_memory_id and status = 'published'
  ) then
    raise exception 'post not found';
  end if;

  select r.id into v_existing
  from public.community_memory_reactions r
  where r.memory_id = p_memory_id
    and r.reaction = p_reaction
    and (
      (v_user is not null and r.user_id = v_user)
      or (v_user is null and r.user_id is null and r.visitor_id = v_visitor)
    );

  if v_existing is not null then
    delete from public.community_memory_reactions where id = v_existing;
    v_reacted := false;
    v_change := -1;
  else
    insert into public.community_memory_reactions (memory_id, reaction, user_id, visitor_id)
    values (p_memory_id, p_reaction, v_user, case when v_user is null then v_visitor end)
    on conflict do nothing;
    -- Zero rows means a second tap landed at the same moment: already counted.
    get diagnostics v_change = row_count;
    v_reacted := true;
  end if;

  update public.community_memories
  set
    reactions = jsonb_set(
      reactions,
      array[p_reaction],
      to_jsonb(greatest(0, coalesce((reactions ->> p_reaction)::integer, 0) + v_change)),
      true
    ),
    updated_at = now()
  where id = p_memory_id
  returning reactions into v_reactions;

  return jsonb_build_object('reacted', v_reacted, 'reactions', v_reactions);
end;
$$;

-- Which posts the caller has liked, so the feed can show their own likes as on.
create or replace function public.community_memory_my_reactions(p_visitor_id text default null)
returns table (memory_id uuid, reaction text)
language sql
stable
security definer
set search_path = public
as $$
  select r.memory_id, r.reaction
  from public.community_memory_reactions r
  where (auth.uid() is not null and r.user_id = auth.uid())
     or (
       auth.uid() is null
       and r.user_id is null
       and r.visitor_id = nullif(left(btrim(coalesce(p_visitor_id, '')), 64), '')
     );
$$;

-- ---------------------------------------------------------------------------
-- Record a share. Returns the post's new share total.
-- ---------------------------------------------------------------------------

create or replace function public.record_community_memory_share(
  p_memory_id uuid,
  p_channel text,
  p_visitor_id text default null
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if p_channel not in ('native', 'whatsapp', 'x', 'facebook', 'copy') then
    raise exception 'invalid share channel';
  end if;

  update public.community_memories
  set share_count = share_count + 1
  where id = p_memory_id and status = 'published'
  returning share_count into v_count;

  if v_count is null then
    raise exception 'post not found';
  end if;

  insert into public.community_memory_shares (memory_id, channel, user_id, visitor_id)
  values (
    p_memory_id,
    p_channel,
    auth.uid(),
    nullif(left(btrim(coalesce(p_visitor_id, '')), 64), '')
  );

  return v_count;
end;
$$;

revoke all on function public.toggle_community_memory_reaction(uuid, text, text) from public;
revoke all on function public.community_memory_my_reactions(text) from public;
revoke all on function public.record_community_memory_share(uuid, text, text) from public;

grant execute on function public.toggle_community_memory_reaction(uuid, text, text) to anon, authenticated;
grant execute on function public.community_memory_my_reactions(text) to anon, authenticated;
grant execute on function public.record_community_memory_share(uuid, text, text) to anon, authenticated;
