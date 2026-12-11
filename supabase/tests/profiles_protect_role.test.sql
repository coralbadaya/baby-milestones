-- Checks for 20261212110000_profiles_protect_role.sql. See local-prelude.sql for how to run.
begin;
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a1', 'user-a@example.com'),
  ('00000000-0000-4000-8000-0000000000a2', 'admin-a@example.com');
update public.profiles set role = 'admin' where id = '00000000-0000-4000-8000-0000000000a2';

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000a1', true);
set local role authenticated;
update public.profiles set role = 'admin', display_name = 'Renamed' where id = '00000000-0000-4000-8000-0000000000a1';
reset role;
do $$
begin
  if (select role <> 'user' or display_name <> 'Renamed' from public.profiles where id = '00000000-0000-4000-8000-0000000000a1') then
    raise exception 'FAILED: a user changed their own role, or could not rename themselves';
  end if;
end $$;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000a2', true);
set local role authenticated;
update public.profiles set role = 'support' where id = '00000000-0000-4000-8000-0000000000a1';
reset role;
do $$
begin
  if (select role <> 'support' from public.profiles where id = '00000000-0000-4000-8000-0000000000a1') then
    raise exception 'FAILED: an admin could not change a role';
  end if;
end $$;

select 'profiles_protect_role: all checks passed' as result;
rollback;
