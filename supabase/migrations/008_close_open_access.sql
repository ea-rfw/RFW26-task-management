-- NOT YET APPLIED. Run this at the moment the team starts signing in.
--
-- Migration 004 opened every core table so the app could work without a
-- session during the testing period. That also means anyone holding the
-- public anon key can read and write the whole database directly, so these
-- have to go before real use. Underneath them sit the owner-scoped policies
-- from 001, which take over the moment these are dropped.
--
-- Apply only once Google sign-in is configured in Supabase Auth, or nobody
-- will be able to get a session and the app will be unusable for everyone.
do $$
declare t text;
begin
  foreach t in array array[
    'users', 'tasks', 'task_shares', 'task_dependencies', 'task_assignees',
    'comments', 'attachments', 'recurring_rules', 'recurring_task_log'
  ] loop
    execute format('drop policy if exists demo_open_%1$s on %1$I', t);
  end loop;
end $$;
