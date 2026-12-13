-- UPI claims. Plus turns on only when an admin approves.
-- Amounts match INR_PRICE_ANCHOR in src/constants/premium.js.
-- plus_promo_open stays in step with PLUS_PROMO_OPEN in that file.

update public.app_flags
set enabled = false,
    updated_at = now()
where key = 'plus_promo_open';

alter table public.memberships drop constraint if exists memberships_source_check;
alter table public.memberships
  add constraint memberships_source_check
  check (source in ('signup_trial', 'promo', 'admin', 'stripe', 'razorpay', 'upi'));

create table if not exists public.upi_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  sku text not null check (sku in ('plus_monthly', 'plus_annual', 'first_year_bundle', 'gift_subscription')),
  amount_inr integer not null check (amount_inr > 0),
  note text not null unique,
  status text not null default 'open' check (status in ('open', 'pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  submitted_at timestamptz,
  decided_at timestamptz
);

create unique index if not exists upi_payments_one_open
  on public.upi_payments (user_id, sku)
  where status in ('open', 'pending');

alter table public.upi_payments enable row level security;
revoke all on table public.upi_payments from public, anon, authenticated;

create or replace function public.upi_payment_json(p public.upi_payments, p_fresh boolean default false)
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'id', p.id,
    'sku', p.sku,
    'amount_inr', p.amount_inr,
    'note', p.note,
    'status', p.status,
    'created_at', p.created_at,
    'submitted_at', p.submitted_at,
    'fresh', p_fresh
  );
$$;

revoke all on function public.upi_payment_json(public.upi_payments, boolean) from public, anon, authenticated;

create or replace function public.claim_upi_payment(p_sku text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_amount integer;
  v_row public.upi_payments;
  v_note text;
  v_try int;
begin
  if v_uid is null then
    raise exception 'sign in required';
  end if;

  v_amount := case p_sku
    when 'plus_monthly' then 399
    when 'plus_annual' then 2499
    when 'first_year_bundle' then 3999
    when 'gift_subscription' then 2999
    else null
  end;
  if v_amount is null then
    raise exception 'unknown plan';
  end if;

  select * into v_row
  from public.upi_payments
  where user_id = v_uid
    and sku = p_sku
    and status in ('open', 'pending')
  limit 1;
  if found then
    return public.upi_payment_json(v_row, false);
  end if;

  for v_try in 1..5 loop
    v_note := 'YT-' || upper(substr(md5(gen_random_uuid()::text), 1, 6));
    begin
      insert into public.upi_payments (user_id, sku, amount_inr, note)
      values (v_uid, p_sku, v_amount, v_note)
      returning * into v_row;
      return public.upi_payment_json(v_row, false);
    exception when unique_violation then
      select * into v_row
      from public.upi_payments
      where user_id = v_uid
        and sku = p_sku
        and status in ('open', 'pending')
      limit 1;
      if found then
        return public.upi_payment_json(v_row, false);
      end if;
    end;
  end loop;

  raise exception 'could not create a payment note';
end;
$$;

revoke all on function public.claim_upi_payment(text) from public, anon;
grant execute on function public.claim_upi_payment(text) to authenticated;

create or replace function public.my_upi_payments()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'sign in required';
  end if;
  return coalesce(
    (
      select jsonb_agg(public.upi_payment_json(p, false) order by p.created_at desc)
      from public.upi_payments p
      where p.user_id = v_uid
        and p.status in ('open', 'pending')
    ),
    '[]'::jsonb
  );
end;
$$;

revoke all on function public.my_upi_payments() from public, anon;
grant execute on function public.my_upi_payments() to authenticated;

create or replace function public.submit_upi_payment(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.upi_payments;
begin
  if v_uid is null then
    raise exception 'sign in required';
  end if;

  update public.upi_payments
  set status = 'pending',
      submitted_at = now()
  where id = p_id
    and user_id = v_uid
    and status = 'open'
  returning * into v_row;
  if found then
    return public.upi_payment_json(v_row, true);
  end if;

  select * into v_row
  from public.upi_payments
  where id = p_id
    and user_id = v_uid
    and status = 'pending';
  if found then
    return public.upi_payment_json(v_row, false);
  end if;

  raise exception 'not allowed';
end;
$$;

revoke all on function public.submit_upi_payment(uuid) from public, anon;
grant execute on function public.submit_upi_payment(uuid) to authenticated;

create or replace function public.admin_list_upi_payments()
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
      select jsonb_agg(to_jsonb(r) order by r.submitted_at)
      from (
        select
          p.id,
          p.user_id,
          p.sku,
          p.amount_inr,
          p.note,
          p.status,
          p.created_at,
          p.submitted_at,
          pr.display_name,
          u.email
        from public.upi_payments p
        join auth.users u on u.id = p.user_id
        left join public.profiles pr on pr.id = p.user_id
        where p.status = 'pending'
      ) r
    ),
    '[]'::jsonb
  );
end;
$$;

revoke all on function public.admin_list_upi_payments() from public, anon;
grant execute on function public.admin_list_upi_payments() to authenticated;

create or replace function public.admin_decide_upi_payment(p_id uuid, p_approve boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.upi_payments;
  v_until timestamptz;
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;

  select * into v_row
  from public.upi_payments
  where id = p_id
    and status = 'pending';
  if not found then
    raise exception 'not pending';
  end if;

  if p_approve is not true then
    update public.upi_payments
    set status = 'rejected',
        decided_at = now()
    where id = p_id
    returning * into v_row;
    return public.upi_payment_json(v_row, false);
  end if;

  v_until := case v_row.sku
    when 'plus_monthly' then now() + interval '30 days'
    else now() + interval '1 year'
  end;

  insert into public.memberships (user_id, plan, status, source, premium_until, updated_at)
  values (v_row.user_id, 'plus', 'active', 'upi', v_until, now())
  on conflict (user_id) do update
  set plan = 'plus',
      status = 'active',
      source = 'upi',
      premium_until = excluded.premium_until,
      updated_at = now();

  update public.upi_payments
  set status = 'approved',
      decided_at = now()
  where id = p_id
  returning * into v_row;

  return public.upi_payment_json(v_row, false);
end;
$$;

revoke all on function public.admin_decide_upi_payment(uuid, boolean) from public, anon;
grant execute on function public.admin_decide_upi_payment(uuid, boolean) to authenticated;
