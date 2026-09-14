-- Someone leaving is not the same as never having been here. Deleting the
-- person would take their tasks with them, or orphan them; this separates the
-- two ideas so the work they were tagged on stays exactly as it is while the
-- door closes behind them.
alter table users add column if not exists has_access boolean not null default true;

-- The name -> address lookup runs before any session exists, so it is also the
-- only place a revoked account can be stopped without leaking which names are
-- real: returning nothing here produces the same "name and password don't
-- match" as a wrong password.
create or replace function public.email_for_name(p_name text)
returns text
language sql
stable
security definer
set search_path to 'public'
as $function$
  select email from public.users
  where lower(name) = lower(trim(p_name)) and has_access
  limit 1;
$function$;

-- Heather resigned. Her 18 tagged tasks stay tagged to her.
update users set has_access = false where name = 'Heather';

-- Closing the door does nothing if she is already inside: ban the account and
-- drop the session and refresh token that would otherwise renew it silently.
update auth.users set banned_until = 'infinity'
 where id = (select auth_user_id from users where name = 'Heather');
delete from auth.refresh_tokens
 where user_id = (select auth_user_id::text from users where name = 'Heather');
delete from auth.sessions
 where user_id = (select auth_user_id from users where name = 'Heather');
