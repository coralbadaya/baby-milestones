-- Checks for 20261213224000_upi_payments.sql. See local-prelude.sql for how to run.
-- Every check raises on failure. The last line printed is "upi_payments: all checks passed".
-- Runs in one transaction and rolls back.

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

with u as (insert into auth.users (email) values ('mum-upi@example.com') returning id)
insert into t_ids select 'mum', id from u;
with u as (insert into auth.users (email) values ('dad-upi@example.com') returning id)
insert into t_ids select 'dad', id from u;
with u as (insert into auth.users (email) values ('admin-upi@example.com') returning id)
insert into t_ids select 'admin', id from u;

update public.profiles set role = 'admin' where id = (select id from t_ids where name = 'admin');

select pg_temp.as_user('mum');

create temp table t_claim (label text primary key, doc jsonb) on commit drop;
insert into t_claim values ('monthly', public.claim_upi_payment('plus_monthly'));

select pg_temp.expect((select (doc->>'amount_inr')::int from t_claim where label = 'monthly') = 399, 'monthly amount is ₹399');
select pg_temp.expect((select doc->>'status' from t_claim where label = 'monthly') = 'open', 'a new claim is open');
select pg_temp.expect((select doc->>'note' from t_claim where label = 'monthly') like 'YT-%', 'the note is a short code');
select pg_temp.expect(jsonb_array_length(public.my_upi_payments()) = 1, 'the parent can see their open claim');
select pg_temp.expect(
  (select status from public.memberships where user_id = (select id from t_ids where name = 'mum')) = 'free',
  'opening a QR does not change the membership'
);

select pg_temp.expect(
  public.claim_upi_payment('plus_monthly')->>'note' = (select doc->>'note' from t_claim where label = 'monthly'),
  'an open claim is reused'
);

select pg_temp.as_user('admin');
select pg_temp.expect(jsonb_array_length(public.admin_list_upi_payments()) = 0, 'an unsent claim stays out of the queue');

select pg_temp.as_user('mum');
do $$
begin
  perform public.admin_list_upi_payments();
  raise exception 'FAILED: a parent listed claims';
exception
  when others then
    if sqlerrm like '%FAILED:%' then raise; end if;
    if sqlerrm not like '%not allowed%' then
      raise exception 'FAILED: parent list raised %', sqlerrm;
    end if;
end $$;

insert into t_claim values ('submitted', public.submit_upi_payment((select (doc->>'id')::uuid from t_claim where label = 'monthly')));
select pg_temp.expect((select doc->>'status' from t_claim where label = 'submitted') = 'pending', 'I have paid marks the claim pending');
select pg_temp.expect((select (doc->>'fresh')::boolean from t_claim where label = 'submitted'), 'the first submit is fresh');
select pg_temp.expect((select (doc->>'amount_inr')::int from t_claim where label = 'submitted') = 399, 'submit keeps the server amount');

select pg_temp.as_user('dad');
do $$
begin
  perform public.submit_upi_payment((select (doc->>'id')::uuid from t_claim where label = 'monthly'));
  raise exception 'FAILED: another parent submitted the claim';
exception
  when others then
    if sqlerrm like '%FAILED:%' then raise; end if;
    if sqlerrm not like '%not allowed%' then
      raise exception 'FAILED: other parent submit raised %', sqlerrm;
    end if;
end $$;

select pg_temp.as_user('admin');
select pg_temp.expect(jsonb_array_length(public.admin_list_upi_payments()) = 1, 'the queue shows the claim');
select pg_temp.expect(
  (public.admin_list_upi_payments()->0->>'amount_inr')::int = 399,
  'the queue keeps ₹399'
);
select pg_temp.expect(
  public.admin_list_upi_payments()->0->>'note' = (select doc->>'note' from t_claim where label = 'monthly'),
  'the queue shows the note'
);

select pg_temp.as_user('mum');
do $$
begin
  perform public.admin_decide_upi_payment((select (doc->>'id')::uuid from t_claim where label = 'monthly'), false);
  raise exception 'FAILED: a parent decided a claim';
exception
  when others then
    if sqlerrm like '%FAILED:%' then raise; end if;
    if sqlerrm not like '%not allowed%' then
      raise exception 'FAILED: parent decide raised %', sqlerrm;
    end if;
end $$;

select pg_temp.as_user('admin');
select public.admin_decide_upi_payment((select (doc->>'id')::uuid from t_claim where label = 'monthly'), false);
select pg_temp.expect(
  (select status from public.memberships where user_id = (select id from t_ids where name = 'mum')) = 'free',
  'reject leaves the membership'
);
select pg_temp.expect(
  (select source is null from public.memberships where user_id = (select id from t_ids where name = 'mum')),
  'reject leaves the source'
);

select pg_temp.as_user('mum');
insert into t_claim values ('annual', public.claim_upi_payment('plus_annual'));
select pg_temp.expect((select (doc->>'amount_inr')::int from t_claim where label = 'annual') = 2499, 'annual amount is ₹2,499');
select public.submit_upi_payment((select (doc->>'id')::uuid from t_claim where label = 'annual'));

select pg_temp.as_user('admin');
select public.admin_decide_upi_payment((select (doc->>'id')::uuid from t_claim where label = 'annual'), true);
select pg_temp.expect(
  (select plan from public.memberships where user_id = (select id from t_ids where name = 'mum')) = 'plus',
  'approve sets plan plus'
);
select pg_temp.expect(
  (select status from public.memberships where user_id = (select id from t_ids where name = 'mum')) = 'active',
  'approve sets status active'
);
select pg_temp.expect(
  (select source from public.memberships where user_id = (select id from t_ids where name = 'mum')) = 'upi',
  'approve sets source upi'
);
select pg_temp.expect(
  (select premium_until > now() + interval '360 days' from public.memberships where user_id = (select id from t_ids where name = 'mum')),
  'a year plan lasts a year'
);

select pg_temp.as_user('dad');
insert into t_claim values ('dad-monthly', public.claim_upi_payment('plus_monthly'));
select public.submit_upi_payment((select (doc->>'id')::uuid from t_claim where label = 'dad-monthly'));
select pg_temp.as_user('admin');
select public.admin_decide_upi_payment((select (doc->>'id')::uuid from t_claim where label = 'dad-monthly'), true);
select pg_temp.expect(
  (select premium_until > now() + interval '29 days' and premium_until < now() + interval '31 days'
   from public.memberships where user_id = (select id from t_ids where name = 'dad')),
  'a month plan lasts 30 days'
);

select pg_temp.as_user('mum');
do $$
begin
  perform public.claim_upi_payment('not-a-plan');
  raise exception 'FAILED: unknown plan was accepted';
exception
  when others then
    if sqlerrm like '%FAILED:%' then raise; end if;
    if sqlerrm not like '%unknown plan%' then
      raise exception 'FAILED: unknown plan raised %', sqlerrm;
    end if;
end $$;

select set_config('request.jwt.claim.sub', '', true);
do $$
begin
  set local role anon;
  perform public.claim_upi_payment('plus_monthly');
  raise exception 'FAILED: anon claimed a payment';
exception
  when insufficient_privilege then
    null;
  when others then
    if sqlerrm like '%FAILED:%' then raise; end if;
    if sqlerrm not like '%sign in required%' and sqlerrm not like '%permission denied%' then
      raise exception 'FAILED: anon claim raised %', sqlerrm;
    end if;
end $$;

reset role;

select 'upi_payments: all checks passed' as result;
rollback;
