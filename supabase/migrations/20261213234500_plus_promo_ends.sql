-- Plus stays open through the end of 31 March 2027, India time.
-- After that instant, is_plus_active ignores the promo flag.
-- Paid, trial, and complimentary memberships are unchanged.

alter table public.app_flags
  add column if not exists ends_at timestamptz;

insert into public.app_flags (key, enabled, ends_at)
values ('plus_promo_open', true, '2027-03-31 23:59:59.999+05:30')
on conflict (key) do update
set enabled = true,
    ends_at = excluded.ends_at,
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
      (
        select enabled and ends_at is not null and ends_at > now()
        from public.app_flags
        where key = 'plus_promo_open'
      ),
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
