-- A signed-in user could make themselves an admin.
--
-- The "profiles_update_own" policy lets a user update their own row (to change
-- their name), and a policy cannot single out columns, so the same update
-- could set `role` to 'admin'. This keeps `role` as it was unless the change
-- comes from an admin, the service role, or one of the database's own
-- functions (which run as their owner).
--
-- Small and on its own so it can be applied straight away. Safe to apply
-- before any code. 20261212120000_platform_members.sql extends the same
-- function to the columns it adds.
--
-- To see whether anyone used the gap:
--   select id, display_name, role, updated_at from public.profiles where role <> 'user';

create or replace function public.profiles_keep_protected()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user not in ('authenticated', 'anon') or public.is_admin() then
    return new;
  end if;
  new.role := old.role;
  new.created_at := old.created_at;
  return new;
end;
$$;

drop trigger if exists profiles_keep_protected on public.profiles;
create trigger profiles_keep_protected
  before update on public.profiles
  for each row execute function public.profiles_keep_protected();
