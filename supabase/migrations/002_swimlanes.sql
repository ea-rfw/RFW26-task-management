-- 002_swimlanes.sql
--
-- Brings the schema in line with the V2 design.
--
-- 1. Priority moves from low/medium/high/asap to the P1-P4 swim lanes that
--    the Team view groups by. The old four values had no stable ordering in
--    the UI and could not express "one P1 above another P1"; order_index
--    already carries the manual rank within a level.
--
-- 2. `category` becomes `lane`, widening from four values to ten. The four
--    original values were really two different things: business areas
--    (business/legal) and personal areas (personal/household). The lane list
--    separates the business areas properly while keeping personal and
--    household, which are flagged non-team in the UI and never appear on the
--    team board.
--
-- 3. Three columns for V2 features that had no home: the NP-license flag,
--    the free-text steps field on a task, and the escalation contact shown
--    on blocked and stuck items.
--
-- Safe as a straight replacement: every task table was empty when this ran.

begin;

-- ---------- priority: low/medium/high/asap -> p1..p4 ----------
alter table public.tasks alter column priority drop default;
alter table public.tasks alter column priority type text using priority::text;

drop type if exists task_priority;
create type task_priority as enum ('p1', 'p2', 'p3', 'p4');

alter table public.tasks
  alter column priority type task_priority using priority::task_priority;
alter table public.tasks alter column priority set default 'p3';

-- ---------- category -> lane, four values -> ten ----------
alter table public.tasks rename column category to lane;

alter table public.tasks alter column lane drop default;
alter table public.tasks alter column lane type text using lane::text;

drop type if exists task_category;
create type task_lane as enum (
  -- business lanes: these appear on the team board
  'admin', 'legal', 'compliance', 'financial', 'practice',
  'supplements', 'marketing', 'technical',
  -- non-team lanes: individual spaces only, never on the team board
  'personal', 'household'
);

alter table public.tasks
  alter column lane type task_lane using lane::task_lane;
alter table public.tasks alter column lane set default 'admin';

alter index if exists tasks_category_idx rename to tasks_lane_idx;

-- ---------- V2 columns ----------

-- "Requires NP License?" from the business tasks sheet. Drives the card
-- badge and the fourth filter toggle.
alter table public.tasks
  add column if not exists requires_license boolean not null default false;

-- Informal breakdown of a task, one step per line. Deliberately free text:
-- steps have no status of their own and are not tracked individually.
alter table public.tasks
  add column if not exists steps text;

-- Who to chase when this task has stalled. Only surfaced on blocked and
-- stuck items.
alter table public.tasks
  add column if not exists escalation_contact text;

commit;
