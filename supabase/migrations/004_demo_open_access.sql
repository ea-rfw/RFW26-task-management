-- TEMPORARY, for the testing period only.
-- Sign-in is off while Google OAuth has no domain to redirect to, so there is
-- no app user for the existing policies to match and every read returns
-- nothing. These open the task tables so the app can be exercised.
-- Drop them all when auth is switched back on.
create policy demo_open_tasks on public.tasks for all using (true) with check (true);
create policy demo_open_task_assignees on public.task_assignees for all using (true) with check (true);
create policy demo_open_task_dependencies on public.task_dependencies for all using (true) with check (true);
create policy demo_open_task_shares on public.task_shares for all using (true) with check (true);
create policy demo_open_comments on public.comments for all using (true) with check (true);
create policy demo_open_attachments on public.attachments for all using (true) with check (true);
create policy demo_open_recurring_rules on public.recurring_rules for all using (true) with check (true);
create policy demo_open_recurring_task_log on public.recurring_task_log for all using (true) with check (true);
create policy demo_open_users on public.users for all using (true) with check (true);
