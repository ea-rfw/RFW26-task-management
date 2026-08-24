-- Migration 004 opened every core table so the app could work without a
-- session during the testing period. That also let anyone holding the public
-- anon key read and write the whole database directly. Sign-in exists now, so
-- these come off and the owner-scoped policies from 001 take over.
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
