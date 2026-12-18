-- Checks for 20261218120000_shop_cart_orders.sql. See local-prelude.sql for how to run.
-- Every check raises on failure. The last line printed is "shop_cart_orders: all checks passed".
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

with u as (insert into auth.users (email) values ('mum-shop@example.com') returning id)
insert into t_ids select 'mum', id from u;
with u as (insert into auth.users (email) values ('admin-shop@example.com') returning id)
insert into t_ids select 'admin', id from u;
update public.profiles set role = 'admin' where id = (select id from t_ids where name = 'admin');

-- The worker (service role) writes a guest cart, a signed-in cart and an order.
insert into public.shop_carts (guest_id, items, item_count, value_inr, site_last)
values (gen_random_uuid(), '[{"kind":"gift","qty":1}]', 1, 5345, 'gifts');
insert into public.shop_carts (user_id, items, item_count, value_inr, site_last)
values ((select id from t_ids where name = 'mum'), '[{"kind":"print","qty":2}]', 2, 4998, 'book');
insert into public.shop_orders (user_id, name, phone, ship_to, address, city, state, pin, items, amount_inr, site)
values ((select id from t_ids where name = 'mum'), 'Asha', '9876543210', 'Asha', '12 Lake Road', 'Jaipur', 'Rajasthan', '302001', '[]', 4998, 'book');

select pg_temp.expect((select number from public.shop_orders limit 1) ~ '^YT-\d{4,}$', 'orders are numbered YT-1001 and up');

-- Only one open cart per account.
do $$
begin
  insert into public.shop_carts (user_id) values ((select id from t_ids where name = 'mum'));
  raise exception 'FAILED: a second open cart was allowed';
exception when unique_violation then null;
end $$;

-- A gift request (old worker) becomes an order.
insert into public.gift_requests (name, phone, ship_to, address, city, state, pin, box)
values ('Ravi', '9123456780', 'Maya', '4 Hill St', 'Pune', 'Maharashtra', '411001', '{"to":"Maya","exampleTotal":5345,"contents":"Gift box"}');
select pg_temp.expect((select count(*) from public.shop_orders where from_gift_request is not null) = 1, 'a new gift request is copied into shop_orders');
select pg_temp.expect((select amount_inr from public.shop_orders where from_gift_request is not null) = 5345, 'the copied order keeps its total');

insert into t_ids select 'order_new', id from public.shop_orders where from_gift_request is null;
insert into t_ids select 'order_old', id from public.shop_orders where from_gift_request is not null;

-- A parent cannot read carts or orders, or call the admin functions.
select pg_temp.as_user('mum');
do $$
begin
  perform 1 from public.shop_carts;
  raise exception 'FAILED: a parent read shop_carts';
exception when insufficient_privilege then null;
end $$;
do $$
begin
  perform 1 from public.shop_orders;
  raise exception 'FAILED: a parent read shop_orders';
exception when insufficient_privilege then null;
end $$;
do $$
begin
  perform public.admin_list_carts('all', null);
  raise exception 'FAILED: a parent listed carts';
exception when others then
  if sqlerrm like 'FAILED%' then raise; end if;
end $$;
do $$
begin
  perform public.shop_book_for((select id from t_ids where name = 'mum'), 'x');
  raise exception 'FAILED: a parent called shop_book_for';
exception when insufficient_privilege then null;
end $$;
reset role;

set local role anon;
do $$
begin
  perform 1 from public.shop_orders;
  raise exception 'FAILED: anon read shop_orders';
exception when insufficient_privilege then null;
end $$;
reset role;

-- An admin sees both carts and both orders, and moves an order forward only.
select pg_temp.as_user('admin');
select pg_temp.expect(jsonb_array_length(public.admin_list_carts('all', null)) = 2, 'admin sees every cart');
select pg_temp.expect(jsonb_array_length(public.admin_list_carts('guest', null)) = 1, 'admin can filter guest carts');
select pg_temp.expect((public.admin_list_carts('signed_in', null) -> 0 ->> 'email') = 'mum-shop@example.com', 'signed-in carts carry the email');
select pg_temp.expect((public.admin_shop_overview() ->> 'in_carts_inr')::int = 10343, 'overview adds up what is in carts');
select pg_temp.expect(jsonb_array_length(public.admin_list_orders(null, null)) = 2, 'admin sees every order');

select public.admin_set_order_status((select id from t_ids where name = 'order_new'), 'paid');
do $$
begin
  perform public.admin_set_order_status((select id from t_ids where name = 'order_new'), 'placed');
  raise exception 'FAILED: an order moved backwards';
exception when others then
  if sqlerrm like 'FAILED%' then raise; end if;
end $$;
select public.admin_set_order_status((select id from t_ids where name = 'order_old'), 'paid');
select public.admin_set_order_status((select id from t_ids where name = 'order_old'), 'packing');
reset role;
select pg_temp.expect((select status from public.gift_requests limit 1) = 'packing', 'the old request follows its order');

select pg_temp.expect(public.shop_prune_carts() = 0, 'fresh carts are kept');
update public.shop_carts set updated_at = now() - interval '61 days' where user_id is null;
select pg_temp.expect(public.shop_prune_carts() = 1, 'old guest carts are removed');

select 'shop_cart_orders: all checks passed';
rollback;
