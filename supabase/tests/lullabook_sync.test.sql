-- Checks for 20261212233000_lullabook_sync.sql. See local-prelude.sql for how to run.
-- Every check raises on failure; the last line printed is "lullabook_sync: all checks passed".
-- Runs in one transaction and rolls back, so it leaves nothing behind.

begin;

create temp table t_ids (name text primary key, id uuid) on commit drop;
grant select on t_ids to authenticated, anon;

create or replace function pg_temp.expect(ok boolean, what text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAILED: %', what; end if;
end $$;

create or replace function pg_temp.as_user(p_name text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', (select id::text from t_ids where name = p_name), true);
  set local role authenticated;
end $$;

with u as (insert into auth.users (email) values ('mum@example.com') returning id)
insert into t_ids select 'mum', id from u;
with u as (insert into auth.users (email) values ('dad@example.com') returning id)
insert into t_ids select 'dad', id from u;

select pg_temp.expect(
  not exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('lullabook_push', 'lullabook_pull', 'lullabook_remove')
      and has_function_privilege('anon', p.oid, 'execute')
  ),
  'anon cannot execute the sync functions'
);

select pg_temp.as_user('mum');

create temp table t_push (label text primary key, doc jsonb) on commit drop;
insert into t_push values ('first', public.lullabook_push('book', 'b1', '{"title":"One"}'::jsonb, 0));
select pg_temp.expect((select (doc->>'applied')::boolean from t_push where label = 'first'), 'first push applies');
select pg_temp.expect((select (doc->>'rev')::int from t_push where label = 'first') = 1, 'first push is rev 1');

select pg_temp.expect(
  (select e->'doc'->>'title' from jsonb_array_elements(public.lullabook_pull(null)) e where e->>'id' = 'b1' and (e->>'removed')::boolean is not true) = 'One',
  'pull returns the book'
);

insert into t_push values ('second', public.lullabook_push('book', 'b1', '{"title":"Two"}'::jsonb, 1));
select pg_temp.expect((select (doc->>'rev')::int from t_push where label = 'second') = 2, 'push at the current rev');

insert into t_push values ('stale', public.lullabook_push('book', 'b1', '{"title":"Stale"}'::jsonb, 1));
select pg_temp.expect((select (doc->>'applied')::boolean from t_push where label = 'stale') is not true, 'a stale rev does not apply');
select pg_temp.expect(
  (select e->'doc'->>'title' from jsonb_array_elements(public.lullabook_pull(null)) e where e->>'id' = 'b1') = 'Two',
  'a stale push leaves the saved book'
);

select public.lullabook_remove('book', 'b1', 2);
select pg_temp.expect(
  not exists (
    select 1 from jsonb_array_elements(public.lullabook_pull(null)) e
    where e->>'id' = 'b1' and (e->>'removed')::boolean is not true
  ),
  'a removal hides the doc from pull'
);

select pg_temp.as_user('dad');
select pg_temp.expect(
  not exists (select 1 from jsonb_array_elements(public.lullabook_pull(null)) e where e->>'id' = 'b1'),
  'another user cannot pull the book'
);
select public.lullabook_push('book', 'b1', '{"title":"Dad"}'::jsonb, 0);

select pg_temp.as_user('mum');
select pg_temp.expect(
  not exists (
    select 1 from jsonb_array_elements(public.lullabook_pull(null)) e
    where e->>'id' = 'b1' and e->'doc'->>'title' = 'Dad'
  ),
  'another user cannot push over the book'
);

select set_config('request.jwt.claim.sub', '', true);

do $$
begin
  set local role anon;
  perform public.lullabook_push('book', 'x', '{}'::jsonb, 0);
  raise exception 'FAILED: anon could push';
exception
  when insufficient_privilege then
    if sqlerrm = 'not signed in' then
      raise exception 'FAILED: anon could call push';
    end if;
end $$;

reset role;

select 'lullabook_sync: all checks passed';

rollback;
