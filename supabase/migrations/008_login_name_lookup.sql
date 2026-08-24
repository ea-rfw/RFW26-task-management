-- Sign-in takes a first name, but the account is keyed to an email address,
-- so the name has to be resolved before there is any session. Reading the
-- users table cannot work at that point: its policy requires an authenticated
-- role, which is exactly what the caller does not yet have.
--
-- This runs as its own owner so the one column sign-in needs is reachable,
-- and nothing else is. It returns only the address, only on an exact
-- (case-insensitive) name match.
create or replace function public.email_for_name(p_name text)
returns text
language sql
stable
security definer
set search_path to 'public'
as $$
  select email from public.users where lower(name) = lower(trim(p_name)) limit 1;
$$;

revoke all on function public.email_for_name(text) from public;
grant execute on function public.email_for_name(text) to anon, authenticated;
