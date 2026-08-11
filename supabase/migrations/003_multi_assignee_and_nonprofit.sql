-- 003_multi_assignee_and_nonprofit.sql
--
-- Two schema changes needed before the real task list can be imported.
--
-- 1. `non_profit` as an eleventh lane. The real data has a DRAN task that
--    doesn't belong in any existing lane, and force-fitting it into Admin
--    would lose the distinction.
--
-- 2. `task_assignees`, so a task can have more than one owner. The design has
--    shown avatar stacks on co-owned tasks since the first mockup, but the
--    schema only ever had a single `assignee_id`. The real data has a task
--    owned jointly by Nataly and Arlene, so this can't be deferred further.
--
--    `assignee_id` stays as the *primary* owner. It drives the one row a task
--    occupies in the team distribution chart, which needs a single answer.
--    `task_assignees` is the full set and includes that primary owner, so
--    "who is on this task" is one query against one table rather than a union.

begin;

-- ---------- eleventh lane ----------
alter type task_lane add value if not exists 'non_profit';

commit;

-- ALTER TYPE ... ADD VALUE cannot be used in the same transaction that
-- references the new value, so the table work runs separately.
begin;

-- ---------- multiple assignees ----------
create table if not exists public.task_assignees (
  task_id uuid not null references public.tasks (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (task_id, user_id)
);

create index if not exists task_assignees_user_idx on public.task_assignees (user_id);

alter table public.task_assignees enable row level security;

-- Visibility follows the task, exactly as task_shares does: if you can see
-- the task, you can see and change who is on it.
create policy task_assignees_select on public.task_assignees
  for select using (
    exists (select 1 from public.tasks t where t.id = task_id and public.can_view_task(t))
  );

create policy task_assignees_insert on public.task_assignees
  for insert with check (
    exists (select 1 from public.tasks t where t.id = task_id and public.can_view_task(t))
  );

create policy task_assignees_delete on public.task_assignees
  for delete using (
    exists (select 1 from public.tasks t where t.id = task_id and public.can_view_task(t))
  );

-- Backfill: every task that already has a primary assignee gets a row, so the
-- join table is authoritative from the start rather than partially populated.
insert into public.task_assignees (task_id, user_id)
select id, assignee_id from public.tasks
where assignee_id is not null
on conflict do nothing;

commit;
