-- Point-in-time export of everything the team has entered. Run against the
-- project and save the single returned value over backup/database-snapshot.json.
--
-- Real ids are kept so relationships survive a restore. Passwords are not
-- included: they live in auth.users, and migration 011 recreates them.
select json_build_object(
  'exported_at', now(),
  'users', (select coalesce(json_agg(row_to_json(t)), '[]'::json) from (
     select id, name, email, role, avatar_color, has_access from users order by name) t),
  'tasks', (select coalesce(json_agg(row_to_json(t)), '[]'::json) from (
     select id, title, description, lane, owner_id, assignee_id, status, priority,
            est_time_minutes, brain_power, due_date, space, order_index,
            requires_license, steps, escalation_contact, unsorted, is_template,
            created_at, completed_at
     from tasks order by order_index) t),
  'task_assignees', (select coalesce(json_agg(row_to_json(t)), '[]'::json) from (
     select task_id, user_id from task_assignees) t),
  'task_dependencies', (select coalesce(json_agg(row_to_json(t)), '[]'::json) from (
     select task_id, blocked_by_task_id from task_dependencies) t),
  'recurring_rules', (select coalesce(json_agg(row_to_json(t)), '[]'::json) from (
     select task_template_id, frequency, day_of_week, day_of_month, every_n, next_due_date
     from recurring_rules) t),
  'task_shares', (select coalesce(json_agg(row_to_json(t)), '[]'::json) from (
     select task_id, user_id from task_shares) t),
  'checklist_ticks', (select coalesce(json_agg(row_to_json(t)), '[]'::json) from (
     select template_id, on_date from checklist_ticks) t),
  'comments', (select coalesce(json_agg(row_to_json(t)), '[]'::json) from (
     select task_id, user_id, body, is_system, created_at from comments order by created_at) t),
  'stickies', (select coalesce(json_agg(row_to_json(t)), '[]'::json) from (
     select user_id, body, tone, when_label, position from stickies order by position) t),
  'notepads', (select coalesce(json_agg(row_to_json(t)), '[]'::json) from (
     select user_id, body from notepads) t),
  'focus_picks', (select coalesce(json_agg(row_to_json(t)), '[]'::json) from (
     select user_id, task_id, position from focus_picks) t),
  'archive_entries', (select coalesce(json_agg(row_to_json(t)), '[]'::json) from (
     select user_id, client_id, kind, body, meta, created_at from archive_entries) t),
  'kpi_entries', (select coalesce(json_agg(row_to_json(t)), '[]'::json) from (
     select kpi_key, week_start, value from kpi_entries) t),
  'kpi_notes', (select coalesce(json_agg(row_to_json(t)), '[]'::json) from (
     select kpi_key, note from kpi_notes) t)
)::text as backup;
