-- Checks for 20261212120000_platform_members.sql. See local-prelude.sql for how to run.
-- Every check raises on failure; the last line printed is "platform_members: all checks passed".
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

-- People --------------------------------------------------------------------

with u as (insert into auth.users (email) values ('mum@example.com') returning id)
insert into t_ids select 'mum', id from u;

with u as (insert into auth.users (email, raw_user_meta_data) values ('viaLink@example.com', '{"signup_app":"yarntrails","signup_via":"lullabook_link","display_name":"Link"}') returning id)
insert into t_ids select 'link', id from u;

with u as (insert into auth.users (email, raw_user_meta_data) values ('studio@example.com', '{"signup_app":"lullabook","signup_via":"signup","display_name":"Studio"}') returning id)
insert into t_ids select 'studio', id from u;

with u as (insert into auth.users (email, raw_user_meta_data) values ('odd@example.com', '{"signup_app":"somewhere","signup_via":"<script>"}') returning id)
insert into t_ids select 'odd', id from u;

with u as (insert into auth.users (email) values ('boss@example.com') returning id)
insert into t_ids select 'boss', id from u;
update public.profiles set role = 'admin' where id = (select id from t_ids where name = 'boss');

-- Sign-up remembers the site -------------------------------------------------

select pg_temp.expect(
  (select (created_on, came_from, came_via) = ('yarntrails', 'yarntrails', 'signup') and joined_at is not null
   from public.profiles where id = (select id from t_ids where name = 'mum')),
  'a plain sign-up is a Yarn Trails user who came by sign-up');

select pg_temp.expect(
  (select came_via = 'lullabook_link' and created_on = 'yarntrails'
   from public.profiles where id = (select id from t_ids where name = 'link')),
  'a Yarn Trails sign-up that arrived from a Lullabook link says so');

select pg_temp.expect(
  (select (created_on, came_from) = ('lullabook', 'lullabook') and came_via is null and joined_at is null
   from public.profiles where id = (select id from t_ids where name = 'studio')),
  'an account made at Lullabook is not yet a Yarn Trails user');

select pg_temp.expect(
  (select (created_on, came_via) = ('yarntrails', 'signup')
   from public.profiles where id = (select id from t_ids where name = 'odd')),
  'unexpected sign-up values count as a plain Yarn Trails sign-up');

select pg_temp.expect(
  (select count(*) = 5 from public.memberships where user_id in (select id from t_ids))
  and (select count(*) = 5 from public.baby_profiles where user_id in (select id from t_ids)),
  'every account still gets its membership and placeholder child');

-- A user cannot change protected columns on their own profile ----------------

select pg_temp.as_user('mum');
update public.profiles
set role = 'admin', created_on = 'lullabook', came_from = 'lullabook', came_via = 'direct',
    joined_at = '2020-01-01', display_name = 'Meera'
where id = (select id from t_ids where name = 'mum');
reset role;

select pg_temp.expect(
  (select role = 'user' and created_on = 'yarntrails' and came_from = 'yarntrails' and came_via = 'signup'
          and joined_at > '2021-01-01' and display_name = 'Meera'
   from public.profiles where id = (select id from t_ids where name = 'mum')),
  'a user can rename themselves but not change role or source');

select pg_temp.as_user('mum');
update public.profiles set role = 'admin' where id = (select id from t_ids where name = 'link');
reset role;
select pg_temp.expect(
  (select role = 'user' from public.profiles where id = (select id from t_ids where name = 'link')),
  'a user cannot touch someone else''s profile');

-- An admin still can -----------------------------------------------------------

select pg_temp.as_user('boss');
update public.profiles set role = 'support' where id = (select id from t_ids where name = 'link');
reset role;
select pg_temp.expect(
  (select role = 'support' from public.profiles where id = (select id from t_ids where name = 'link')),
  'an admin can change a role');

-- Becoming a Lullabook user ---------------------------------------------------

select pg_temp.as_user('mum');
create temp table t_first on commit drop as select public.lullabook_register('baby_book_print', null, 'Mum') as j;
reset role;
select pg_temp.expect(
  (select j->>'came_from' = 'yarntrails' and j->>'came_via' = 'baby_book_print' and (j->>'is_new')::boolean
          and j->>'display_name' = 'Meera' and j->>'relation' = 'Mum' from t_first),
  'a Yarn Trails user is added to Lullabook on first visit, with their name');

select pg_sleep(0.01);
select pg_temp.as_user('mum');
create temp table t_second on commit drop as select public.lullabook_register('sign_in', 'Someone Else', 'Dad') as j;
reset role;
select pg_temp.expect(
  (select j->>'came_via' = 'baby_book_print' and not (j->>'is_new')::boolean and j->>'display_name' = 'Meera'
          and (j->>'last_seen_at')::timestamptz > (j->>'joined_at')::timestamptz from t_second),
  'a later visit keeps the first arrival and only notes the visit');
select pg_temp.expect((select count(*) = 1 from lullabook.members where user_id = (select id from t_ids where name = 'mum')), 'one row per user');

select pg_temp.as_user('studio');
create temp table t_studio on commit drop as select public.lullabook_register('signup', 'Studio Owner', null) as j;
reset role;
select pg_temp.expect(
  (select j->>'came_from' = 'lullabook' and j->>'came_via' = 'signup' and j->>'display_name' = 'Studio Owner' from t_studio),
  'an account made at Lullabook came from Lullabook');

select pg_temp.as_user('odd');
create temp table t_odd on commit drop as select public.lullabook_register('anything', repeat('x', 500), null) as j;
reset role;
select pg_temp.expect(
  (select j->>'came_via' = 'sign_in' and length(j->>'display_name') = 80 from t_odd),
  'an unknown way in counts as a sign-in, and a long name is cut');

select pg_temp.as_user('mum');
create temp table t_upd on commit drop as select public.lullabook_update_me('Meera S', 'Parent') as j;
reset role;
select pg_temp.expect((select j->>'display_name' = 'Meera S' and j->>'relation' = 'Parent' and j->>'came_via' = 'baby_book_print' from t_upd), 'a Lullabook user can change their name there');
select pg_temp.expect(
  (select display_name = 'Meera' from public.profiles where id = (select id from t_ids where name = 'mum')),
  '…without changing their Yarn Trails name');

-- Lullabook's list is not open to the API -------------------------------------

do $$
begin
  perform pg_temp.as_user('mum');
  begin
    perform count(*) from lullabook.members;
    raise exception 'FAILED: a signed-in user could read lullabook.members';
  exception when insufficient_privilege then null;
  end;
  reset role;
end $$;

do $$
begin
  set local role anon;
  begin
    perform public.lullabook_register('signup', null, null);
    raise exception 'FAILED: a signed-out visitor could register';
  exception when insufficient_privilege then null;
  end;
  reset role;
end $$;

-- An account made at Lullabook opens Yarn Trails -------------------------------

select pg_temp.as_user('studio');
select public.yarntrails_mark_joined('lullabook_link');
select public.yarntrails_mark_joined('direct');
reset role;
select pg_temp.expect(
  (select joined_at is not null and came_via = 'lullabook_link' and came_from = 'lullabook'
   from public.profiles where id = (select id from t_ids where name = 'studio')),
  'first use of Yarn Trails is recorded once, and still says the account came from Lullabook');

select pg_temp.as_user('mum');
select public.yarntrails_mark_joined('lullabook_link');
reset role;
select pg_temp.expect(
  (select came_via = 'signup' from public.profiles where id = (select id from t_ids where name = 'mum')),
  'someone already a Yarn Trails user is left as they were');

-- Admin -----------------------------------------------------------------------

select pg_temp.as_user('boss');
create temp table t_list on commit drop as select * from public.admin_list_users();
create temp table t_src on commit drop as select public.admin_user_sources() as j;
create temp table t_one on commit drop as select public.admin_user_source((select id from t_ids where name = 'mum')) as j;
reset role;

select pg_temp.expect(
  (select came_from = 'yarntrails' and lullabook_came_via = 'baby_book_print' and lullabook_joined_at is not null
   from t_list where id = (select id from t_ids where name = 'mum'))
  and (select created_on = 'lullabook' and came_via = 'lullabook_link' and lullabook_came_via = 'signup'
       from t_list where id = (select id from t_ids where name = 'studio'))
  and (select lullabook_joined_at is null from t_list where id = (select id from t_ids where name = 'link')),
  'the admin list shows each user''s source on both sites');

select pg_temp.expect(
  (select (j->>'made_at_lullabook')::int >= 1 and (j->>'lullabook_users')::int >= 3
          and (j->>'lullabook_from_yarntrails')::int >= 2 and (j->>'yarntrails_from_lullabook')::int >= 1
          and (j->>'use_both')::int >= 3 and (j->'lullabook_via'->>'baby_book_print')::int >= 1
          and (j->'yarntrails_via'->>'lullabook_link')::int >= 2 from t_src),
  'the admin counts add up');

select pg_temp.expect(
  (select j->>'created_on' = 'yarntrails' and j->'lullabook'->>'came_via' = 'baby_book_print'
          and j->'yarntrails'->>'came_via' = 'signup' from t_one),
  'the admin user page shows one user''s source');

do $$
begin
  perform pg_temp.as_user('mum');
  begin
    perform public.admin_user_sources();
    raise exception 'FAILED: a normal user could read the admin counts';
  exception when raise_exception then
    if sqlerrm like 'FAILED%' then raise; end if;
  end;
  reset role;
end $$;

select 'platform_members: all checks passed' as result;
rollback;
