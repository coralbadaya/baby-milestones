-- One cart for book.yarntrails.com and gifts.yarntrails.com, orders paid by UPI,
-- and an admin view of both.
--
-- The Lullabook worker reads and writes carts and orders with the service role.
-- Nobody else can read or write either table: carts and addresses stay off the
-- public key. Admins read them through the admin_* functions below, which check
-- public.is_admin() first.
--
-- A cart belongs to a signed-in account (user_id) or, before signing in, to a
-- browser (guest_id, a random id in an HttpOnly cookie on .yarntrails.com).
-- Lines carry ids and choices only; the worker prices them from its catalogue
-- and stores the value here so admin can see what is sitting in carts.
--
-- Existing gift requests are copied into shop_orders, and a trigger copies any
-- that arrive before the new worker is deployed. Safe to apply before the code.

create sequence if not exists public.shop_order_number start 1001;

create table if not exists public.shop_carts (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid,
  user_id uuid references auth.users (id) on delete cascade,
  status text not null default 'open' check (status in ('open', 'ordered', 'merged')),
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  item_count integer not null default 0 check (item_count >= 0),
  value_inr integer not null default 0 check (value_inr >= 0),
  site_last text check (site_last in ('book', 'gifts')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (guest_id is not null or user_id is not null)
);

create unique index if not exists shop_carts_one_open_per_user
  on public.shop_carts (user_id) where status = 'open' and user_id is not null;
create unique index if not exists shop_carts_one_open_per_guest
  on public.shop_carts (guest_id) where status = 'open' and user_id is null;
create index if not exists shop_carts_updated on public.shop_carts (updated_at desc);

alter table public.shop_carts enable row level security;
revoke all on table public.shop_carts from public, anon, authenticated;

create table if not exists public.shop_orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default ('YT-' || nextval('public.shop_order_number')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status text not null default 'placed'
    check (status in ('placed', 'paid_claimed', 'paid', 'packing', 'sent', 'cancelled')),
  user_id uuid references auth.users (id) on delete set null,
  guest_id uuid,
  cart_id uuid,
  idem_key text unique check (idem_key is null or char_length(idem_key) between 8 and 80),
  name text not null,
  phone text not null,
  email text,
  ship_to text not null,
  address text not null,
  city text not null,
  state text not null,
  pin text not null,
  note text,
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  amount_inr integer not null check (amount_inr >= 0),
  site text check (site in ('book', 'gifts')),
  paid_claimed_at timestamptz,
  paid_at timestamptz,
  sent_at timestamptz,
  cancelled_at timestamptz,
  from_gift_request uuid unique
);

create index if not exists shop_orders_created on public.shop_orders (created_at desc);
create index if not exists shop_orders_user on public.shop_orders (user_id);
create index if not exists shop_orders_guest on public.shop_orders (guest_id);

alter table public.shop_orders enable row level security;
revoke all on table public.shop_orders from public, anon, authenticated;
revoke all on sequence public.shop_order_number from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Gift requests become orders
-- ---------------------------------------------------------------------------

create or replace function public.shop_order_from_gift_request(r public.gift_requests)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.shop_orders (
    created_at, updated_at, status, user_id, name, phone, email, ship_to, address, city, state, pin, note,
    items, amount_inr, site, from_gift_request
  )
  values (
    r.created_at, r.created_at,
    case r.status when 'requested' then 'placed' else r.status end,
    r.user_id, r.name, r.phone, r.email, r.ship_to, r.address, r.city, r.state, r.pin, r.note,
    jsonb_build_array(jsonb_build_object(
      'kind', 'gift',
      'legacy', true,
      'qty', 1,
      'name', 'Gift box for ' || coalesce(nullif(r.box ->> 'to', ''), 'a little one'),
      'summary', coalesce(r.box ->> 'contents', ''),
      'unit_inr', coalesce((r.box ->> 'exampleTotal')::integer, 0),
      'box', r.box
    )),
    coalesce((r.box ->> 'exampleTotal')::integer, 0),
    'gifts',
    r.id
  )
  on conflict (from_gift_request) do nothing;
$$;

revoke all on function public.shop_order_from_gift_request(public.gift_requests) from public, anon, authenticated;

select public.shop_order_from_gift_request(g) from public.gift_requests g;

create or replace function public.gift_requests_to_orders()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.shop_order_from_gift_request(new);
  return new;
end;
$$;

revoke all on function public.gift_requests_to_orders() from public, anon, authenticated;

drop trigger if exists gift_requests_to_orders on public.gift_requests;
create trigger gift_requests_to_orders
  after insert on public.gift_requests
  for each row execute function public.gift_requests_to_orders();

-- ---------------------------------------------------------------------------
-- A printed book: the worker checks the book is the buyer's own
-- ---------------------------------------------------------------------------

-- The lullabook schema is not exposed to the API. This is the only way the
-- worker sees a book, and it sees only the facts a print order needs.
create or replace function public.shop_book_for(p_user uuid, p_book text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', d.id,
    'title', left(coalesce(d.doc ->> 'title', ''), 120),
    'pages', case when jsonb_typeof(d.doc -> 'pages') = 'array' then jsonb_array_length(d.doc -> 'pages') else 0 end,
    'size', d.doc -> 'settings' -> 'printSize',
    'story', d.doc -> 'settings' ->> 'story'
  )
  from lullabook.documents d
  where d.user_id = p_user
    and d.kind = 'book'
    and d.id = p_book
    and coalesce(d.doc ->> 'kind', 'book') = 'book';
$$;

revoke all on function public.shop_book_for(uuid, text) from public, anon, authenticated;
grant execute on function public.shop_book_for(uuid, text) to service_role;

-- ---------------------------------------------------------------------------
-- Admin
-- ---------------------------------------------------------------------------

create or replace function public.admin_shop_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  return jsonb_build_object(
    'open_carts', (select count(*) from public.shop_carts where status = 'open' and item_count > 0),
    'open_carts_signed_in', (select count(*) from public.shop_carts where status = 'open' and item_count > 0 and user_id is not null),
    'in_carts_inr', (select coalesce(sum(value_inr), 0) from public.shop_carts where status = 'open' and item_count > 0),
    'orders', (
      select coalesce(jsonb_object_agg(status, n), '{}'::jsonb)
      from (select status, count(*) as n from public.shop_orders group by status) s
    ),
    'awaiting_payment_inr', (select coalesce(sum(amount_inr), 0) from public.shop_orders where status in ('placed', 'paid_claimed')),
    'paid_inr', (select coalesce(sum(amount_inr), 0) from public.shop_orders where status in ('paid', 'packing', 'sent'))
  );
end;
$$;

revoke all on function public.admin_shop_overview() from public, anon;
grant execute on function public.admin_shop_overview() to authenticated;

-- p_filter: 'all' | 'signed_in' | 'guest' | 'stale' (no change for 3 days)
create or replace function public.admin_list_carts(p_filter text default 'all', p_user uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  return coalesce(
    (
      select jsonb_agg(to_jsonb(r) order by r.updated_at desc)
      from (
        select c.id, c.user_id, c.guest_id is not null and c.user_id is null as guest, c.items, c.item_count,
               c.value_inr, c.site_last, c.created_at, c.updated_at, u.email, pr.display_name
        from public.shop_carts c
        left join auth.users u on u.id = c.user_id
        left join public.profiles pr on pr.id = c.user_id
        where c.status = 'open'
          and c.item_count > 0
          and (p_user is null or c.user_id = p_user)
          and case coalesce(p_filter, 'all')
                when 'signed_in' then c.user_id is not null
                when 'guest' then c.user_id is null
                when 'stale' then c.updated_at < now() - interval '3 days'
                else true
              end
        order by c.updated_at desc
        limit 500
      ) r
    ),
    '[]'::jsonb
  );
end;
$$;

revoke all on function public.admin_list_carts(text, uuid) from public, anon;
grant execute on function public.admin_list_carts(text, uuid) to authenticated;

create or replace function public.admin_list_orders(p_status text default null, p_user uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  return coalesce(
    (
      select jsonb_agg(to_jsonb(r) order by r.created_at desc)
      from (
        select o.*, u.email as account_email
        from public.shop_orders o
        left join auth.users u on u.id = o.user_id
        where (p_status is null or p_status = '' or o.status = p_status)
          and (p_user is null or o.user_id = p_user)
        order by o.created_at desc
        limit 500
      ) r
    ),
    '[]'::jsonb
  );
end;
$$;

revoke all on function public.admin_list_orders(text, uuid) from public, anon;
grant execute on function public.admin_list_orders(text, uuid) to authenticated;

-- An order moves forward one step at a time. "paid_claimed" can go back to
-- "placed" when the money has not arrived.
create or replace function public.shop_order_next_ok(p_from text, p_to text)
returns boolean
language sql
immutable
as $$
  select case p_from
    when 'placed' then p_to in ('paid_claimed', 'paid', 'cancelled')
    when 'paid_claimed' then p_to in ('placed', 'paid', 'cancelled')
    when 'paid' then p_to in ('packing', 'cancelled')
    when 'packing' then p_to in ('sent', 'cancelled')
    else false
  end;
$$;

create or replace function public.admin_set_order_status(p_id uuid, p_status text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.shop_orders;
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  select * into v_row from public.shop_orders where id = p_id for update;
  if not found then
    raise exception 'no such order';
  end if;
  if not public.shop_order_next_ok(v_row.status, p_status) then
    raise exception 'cannot move an order from % to %', v_row.status, p_status;
  end if;
  update public.shop_orders
  set status = p_status,
      updated_at = now(),
      paid_at = case when p_status = 'paid' then now() else paid_at end,
      sent_at = case when p_status = 'sent' then now() else sent_at end,
      cancelled_at = case when p_status = 'cancelled' then now() else cancelled_at end
  where id = p_id
  returning * into v_row;
  -- Keep the old table in step for anything still reading it.
  if v_row.from_gift_request is not null and p_status in ('packing', 'sent') then
    update public.gift_requests set status = p_status where id = v_row.from_gift_request;
  end if;
  return to_jsonb(v_row);
end;
$$;

revoke all on function public.admin_set_order_status(uuid, text) from public, anon;
grant execute on function public.admin_set_order_status(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Clean-up: called daily by the analytics rollup cron (service role)
-- ---------------------------------------------------------------------------

create or replace function public.shop_prune_carts()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_n integer;
begin
  delete from public.shop_carts
  where (status = 'open' and user_id is null and updated_at < now() - interval '60 days')
     or (status = 'open' and item_count = 0 and updated_at < now() - interval '60 days')
     or (status in ('ordered', 'merged') and updated_at < now() - interval '30 days');
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

revoke all on function public.shop_prune_carts() from public, anon, authenticated;
grant execute on function public.shop_prune_carts() to service_role;
