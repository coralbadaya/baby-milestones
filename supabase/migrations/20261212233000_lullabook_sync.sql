-- Books, children and gallery uploads for a signed-in Lullabook account.
--
-- The lullabook schema stays unexposed. The three functions below are the
-- only way in. Files live in the private `lullabook` bucket, under the
-- account's own folder.
--
-- Safe to apply before the app that calls it.

create schema if not exists lullabook;
revoke all on schema lullabook from public, anon, authenticated;

create table if not exists lullabook.documents (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('book', 'kid', 'gallery')),
  id text not null check (char_length(id) between 1 and 80),
  doc jsonb not null,
  rev integer not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, id)
);

create table if not exists lullabook.removals (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('book', 'kid', 'gallery')),
  id text not null check (char_length(id) between 1 and 80),
  rev integer not null,
  removed_at timestamptz not null default now(),
  primary key (user_id, kind, id)
);

alter table lullabook.documents enable row level security;
alter table lullabook.removals enable row level security;

create or replace function public.lullabook_push(p_kind text, p_id text, p_doc jsonb, p_base_rev integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_rev integer;
  v_doc jsonb;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_kind not in ('book', 'kid', 'gallery') or p_id is null or char_length(p_id) < 1 or char_length(p_id) > 80 then
    raise exception 'invalid document' using errcode = '22023';
  end if;
  if p_doc is null or jsonb_typeof(p_doc) <> 'object' then
    raise exception 'invalid document' using errcode = '22023';
  end if;

  select rev, doc into v_rev, v_doc
  from lullabook.documents
  where user_id = v_user and kind = p_kind and id = p_id
  for update;

  if found then
    if v_rev <> p_base_rev then
      return jsonb_build_object('applied', false, 'rev', v_rev, 'doc', v_doc);
    end if;
    update lullabook.documents
    set doc = p_doc, rev = v_rev + 1, updated_at = now()
    where user_id = v_user and kind = p_kind and id = p_id;
    delete from lullabook.removals where user_id = v_user and kind = p_kind and id = p_id;
    return jsonb_build_object('applied', true, 'rev', v_rev + 1, 'doc', p_doc);
  end if;

  if p_base_rev <> 0 then
    select rev into v_rev from lullabook.removals where user_id = v_user and kind = p_kind and id = p_id;
    return jsonb_build_object('applied', false, 'rev', coalesce(v_rev, 0), 'doc', null);
  end if;

  insert into lullabook.documents (user_id, kind, id, doc, rev)
  values (v_user, p_kind, p_id, p_doc, 1);
  delete from lullabook.removals where user_id = v_user and kind = p_kind and id = p_id;
  return jsonb_build_object('applied', true, 'rev', 1, 'doc', p_doc);
end;
$$;

create or replace function public.lullabook_remove(p_kind text, p_id text, p_base_rev integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_rev integer;
  v_doc jsonb;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_kind not in ('book', 'kid', 'gallery') or p_id is null or char_length(p_id) < 1 or char_length(p_id) > 80 then
    raise exception 'invalid document' using errcode = '22023';
  end if;

  select rev, doc into v_rev, v_doc
  from lullabook.documents
  where user_id = v_user and kind = p_kind and id = p_id
  for update;

  if found then
    if v_rev <> p_base_rev then
      return jsonb_build_object('applied', false, 'rev', v_rev, 'doc', v_doc);
    end if;
    delete from lullabook.documents where user_id = v_user and kind = p_kind and id = p_id;
    insert into lullabook.removals (user_id, kind, id, rev)
    values (v_user, p_kind, p_id, v_rev + 1)
    on conflict (user_id, kind, id) do update set rev = excluded.rev, removed_at = now();
    return jsonb_build_object('applied', true, 'rev', v_rev + 1, 'doc', null);
  end if;

  if p_base_rev <> 0 then
    select rev into v_rev from lullabook.removals where user_id = v_user and kind = p_kind and id = p_id;
    return jsonb_build_object('applied', false, 'rev', coalesce(v_rev, 0), 'doc', null);
  end if;

  insert into lullabook.removals (user_id, kind, id, rev)
  values (v_user, p_kind, p_id, 1)
  on conflict (user_id, kind, id) do update set rev = excluded.rev, removed_at = now();
  return jsonb_build_object('applied', true, 'rev', 1, 'doc', null);
end;
$$;

create or replace function public.lullabook_pull(p_since timestamptz)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  return (
    select coalesce(jsonb_agg(row_data), '[]'::jsonb)
    from (
      select jsonb_build_object(
        'kind', d.kind, 'id', d.id, 'doc', d.doc, 'rev', d.rev,
        'updated_at', d.updated_at, 'removed', false
      ) as row_data
      from lullabook.documents d
      where d.user_id = v_user and (p_since is null or d.updated_at > p_since)
      union all
      select jsonb_build_object(
        'kind', r.kind, 'id', r.id, 'rev', r.rev,
        'updated_at', r.removed_at, 'removed', true
      )
      from lullabook.removals r
      where r.user_id = v_user and (p_since is null or r.removed_at > p_since)
    ) pulled
  );
end;
$$;

revoke all on function public.lullabook_push(text, text, jsonb, integer) from public, anon;
revoke all on function public.lullabook_remove(text, text, integer) from public, anon;
revoke all on function public.lullabook_pull(timestamptz) from public, anon;
grant execute on function public.lullabook_push(text, text, jsonb, integer) to authenticated;
grant execute on function public.lullabook_remove(text, text, integer) to authenticated;
grant execute on function public.lullabook_pull(timestamptz) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lullabook', 'lullabook', false, 52428800, null)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "lullabook_select_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'lullabook'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "lullabook_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'lullabook'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "lullabook_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'lullabook'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'lullabook'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "lullabook_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'lullabook'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
