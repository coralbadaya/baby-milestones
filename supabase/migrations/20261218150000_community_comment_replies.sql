-- Community feed: one level of replies under a comment.
-- A reply is a comment with parent_id set to a top-level comment on the same post.
-- A reply to a reply is filed under that reply's top-level comment.

alter table public.community_memory_comments
  add column if not exists parent_id uuid
    references public.community_memory_comments (id) on delete cascade;

create index if not exists community_memory_comments_parent_idx
  on public.community_memory_comments (parent_id);

create or replace function public.community_comment_reply_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  parent record;
begin
  if new.parent_id is null then
    return new;
  end if;

  select id, memory_id, parent_id into parent
  from public.community_memory_comments
  where id = new.parent_id;

  if parent.id is null or parent.memory_id <> new.memory_id then
    raise exception 'A reply must answer a comment on the same post';
  end if;

  -- Keep threads one level deep.
  if parent.parent_id is not null then
    new.parent_id := parent.parent_id;
  end if;

  return new;
end;
$$;

drop trigger if exists community_comment_reply_guard on public.community_memory_comments;

create trigger community_comment_reply_guard
  before insert or update of parent_id on public.community_memory_comments
  for each row execute function public.community_comment_reply_guard();
