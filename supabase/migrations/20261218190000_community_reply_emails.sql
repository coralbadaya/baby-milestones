-- Community feed: email a parent when someone replies to their comment or
-- comments on their post. The function community-comment-notify sends the mail;
-- this file holds each person's choice and a record of every mail.

-- ---------------------------------------------------------------------------
-- Each person's choice. No row means "yes, email me".
-- ---------------------------------------------------------------------------
create table if not exists public.community_email_prefs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  reply_emails boolean not null default true,
  unsubscribe_token uuid not null default gen_random_uuid() unique,
  updated_at timestamptz not null default now()
);

alter table public.community_email_prefs enable row level security;

drop policy if exists "community_email_prefs_own_select" on public.community_email_prefs;
create policy "community_email_prefs_own_select"
  on public.community_email_prefs for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "community_email_prefs_own_insert" on public.community_email_prefs;
create policy "community_email_prefs_own_insert"
  on public.community_email_prefs for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "community_email_prefs_own_update" on public.community_email_prefs;
create policy "community_email_prefs_own_update"
  on public.community_email_prefs for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- One click from the email turns them off, without signing in.
create or replace function public.community_reply_emails_off(p_token uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  was boolean;
begin
  select reply_emails into was
  from public.community_email_prefs
  where unsubscribe_token = p_token;

  if not found then
    return jsonb_build_object('success', false);
  end if;

  update public.community_email_prefs
  set reply_emails = false, updated_at = now()
  where unsubscribe_token = p_token;

  return jsonb_build_object('success', true, 'already_off', not was);
end;
$$;

revoke all on function public.community_reply_emails_off(uuid) from public;
grant execute on function public.community_reply_emails_off(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- A record of every mail: one per comment and person, so a retry never sends twice.
-- Only the server reads or writes it.
-- ---------------------------------------------------------------------------
create table if not exists public.community_comment_emails (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.community_memory_comments (id) on delete cascade,
  memory_id uuid not null references public.community_memories (id) on delete cascade,
  recipient_id uuid not null references auth.users (id) on delete cascade,
  reason text not null check (reason in ('reply', 'post')),
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed', 'skipped')),
  provider_id text,
  error text,
  created_at timestamptz not null default now(),
  unique (comment_id, recipient_id)
);

create index if not exists community_comment_emails_recent_idx
  on public.community_comment_emails (recipient_id, memory_id, created_at desc);

alter table public.community_comment_emails enable row level security;

drop policy if exists "community_comment_emails_staff_select" on public.community_comment_emails;
create policy "community_comment_emails_staff_select"
  on public.community_comment_emails for select
  to authenticated
  using (public.is_staff());
