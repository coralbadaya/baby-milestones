-- Open promo: Plus quotas and feature checks succeed for every signed-in account.
-- Paid memberships stay unchanged. Turn the flag off to restore Basic limits.
-- The JS flag PLUS_PROMO_OPEN in src/constants/premium.js must stay in step.

create table if not exists public.app_flags (
  key text primary key,
  enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.app_flags enable row level security;

revoke all on table public.app_flags from public, anon, authenticated;

insert into public.app_flags (key, enabled)
values ('plus_promo_open', true)
on conflict (key) do update
set enabled = excluded.enabled,
    updated_at = now();

create or replace function public.is_plus_active(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce(
      (select enabled from public.app_flags where key = 'plus_promo_open'),
      false
    )
    or exists (
      select 1 from public.memberships m
      where m.user_id = p_user_id
        and (
          m.status = 'comp'
          or (m.status = 'active' and (m.premium_until is null or m.premium_until > now()))
          or (m.status = 'trial' and m.trial_ends_at > now())
        )
    );
$$;
