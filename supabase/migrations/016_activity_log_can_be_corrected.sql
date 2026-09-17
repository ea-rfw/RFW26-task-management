-- comments could be inserted and read but never updated or deleted, and row
-- level security refuses silently rather than erroring. So "replace this
-- task's comments" deleted nothing and inserted everything a second time:
-- a third of the log had become duplicates, and deleting a comment in the app
-- never actually deleted it.
--
-- The new rules match the read rule exactly -- if you can see the task, you
-- can maintain its log -- which is what the app already assumed everywhere
-- else.
create policy comments_update on comments for update
  using (exists (select 1 from tasks t where t.id = comments.task_id and can_view_task(t)))
  with check (exists (select 1 from tasks t where t.id = comments.task_id and can_view_task(t)));

create policy comments_delete on comments for delete
  using (exists (select 1 from tasks t where t.id = comments.task_id and can_view_task(t)));

-- Same omission: a recurring rule could be created and changed but not
-- removed, so retiring a routine left its schedule behind. The template's own
-- deletion may cascade to it, but a delete that quietly does nothing is not
-- something to rely on.
create policy recurring_rules_delete on recurring_rules for delete
  using (exists (
    select 1 from tasks t
    where t.id = recurring_rules.task_template_id and can_view_task(t)
  ));

-- Clear what the bug produced, keeping the earliest copy of each entry so the
-- surviving timestamp is the one the thing actually happened at.
with ranked as (
  select id, row_number() over (
           partition by task_id, body, is_system
           order by created_at, id
         ) as copy_no
  from comments
)
delete from comments
where id in (select id from ranked where copy_no > 1);
