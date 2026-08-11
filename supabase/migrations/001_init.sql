-- ============================================================
-- RFW Task Management — initial schema (Phase 1)
-- ============================================================

create extension if not exists "pgcrypto";

-- ---------- enums ----------
create type user_role as enum ('super_admin', 'standard');
create type task_category as enum ('business', 'personal', 'legal', 'household');
create type task_status as enum ('todo', 'in_progress', 'blocked', 'stuck', 'done');
create type task_priority as enum ('low', 'medium', 'high', 'asap');
create type recurring_frequency as enum ('daily', 'weekly', 'monthly');

-- ---------- users ----------
-- Mirrors auth.users; id is shared with auth.users.id once real accounts are linked.
-- Phase 1 seeds placeholder rows with null auth_user_id; a login swaps in the real one.
create table public.users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users (id) on delete set null,
  name text not null,
  email text unique not null,
  role user_role not null default 'standard',
  avatar_color text not null default 'purple',
  avatar_url text,
  created_at timestamptz not null default now()
);

-- ---------- tasks ----------
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category task_category not null default 'business',
  owner_id uuid references public.users (id) on delete set null,
  assignee_id uuid references public.users (id) on delete set null,
  status task_status not null default 'todo',
  priority task_priority not null default 'medium',
  est_time_minutes integer,
  brain_power smallint check (brain_power between 1 and 5),
  due_date date,
  -- whose individual space this task lives in; null = team-visible task
  space uuid references public.users (id) on delete set null,
  is_template boolean not null default false,
  recurring_rule_id uuid,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index tasks_space_idx on public.tasks (space);
create index tasks_assignee_idx on public.tasks (assignee_id);
create index tasks_owner_idx on public.tasks (owner_id);
create index tasks_status_idx on public.tasks (status);
create index tasks_priority_idx on public.tasks (priority);
create index tasks_due_date_idx on public.tasks (due_date);

-- ---------- task_shares ----------
create table public.task_shares (
  task_id uuid not null references public.tasks (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (task_id, user_id)
);

-- ---------- task_dependencies ----------
create table public.task_dependencies (
  task_id uuid not null references public.tasks (id) on delete cascade,
  blocked_by_task_id uuid not null references public.tasks (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (task_id, blocked_by_task_id),
  check (task_id <> blocked_by_task_id)
);

-- ---------- comments ----------
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  user_id uuid references public.users (id) on delete set null,
  body text not null,
  is_system boolean not null default false,
  created_at timestamptz not null default now()
);

create index comments_task_idx on public.comments (task_id, created_at);

-- ---------- attachments ----------
create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  uploaded_by uuid references public.users (id) on delete set null,
  file_url text not null,
  file_name text not null,
  created_at timestamptz not null default now()
);

create index attachments_task_idx on public.attachments (task_id);

-- ---------- recurring_rules ----------
create table public.recurring_rules (
  id uuid primary key default gen_random_uuid(),
  task_template_id uuid not null references public.tasks (id) on delete cascade,
  frequency recurring_frequency not null,
  day_of_week smallint check (day_of_week between 0 and 6),
  day_of_month smallint check (day_of_month between 1 and 31),
  next_due_date date not null,
  created_at timestamptz not null default now()
);

alter table public.tasks
  add constraint tasks_recurring_rule_fk
  foreign key (recurring_rule_id) references public.recurring_rules (id) on delete set null;

-- ---------- completed_instances (missed/late recurring history) ----------
create table public.recurring_task_log (
  id uuid primary key default gen_random_uuid(),
  recurring_rule_id uuid not null references public.recurring_rules (id) on delete cascade,
  task_id uuid references public.tasks (id) on delete set null,
  due_date date not null,
  completed_at timestamptz,
  status text not null default 'pending', -- pending | done | missed
  created_at timestamptz not null default now()
);

-- ============================================================
-- Helper functions
-- ============================================================

create or replace function public.current_app_user_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.users where auth_user_id = auth.uid();
$$;

create or replace function public.is_super_admin(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role = 'super_admin' from public.users where id = uid), false);
$$;

create or replace function public.can_view_task(t public.tasks)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    t.space is null
    or public.current_app_user_id() = t.space
    or public.is_super_admin(public.current_app_user_id())
    or public.current_app_user_id() = t.assignee_id
    or public.current_app_user_id() = t.owner_id
    or exists (
      select 1 from public.task_shares s
      where s.task_id = t.id and s.user_id = public.current_app_user_id()
    );
$$;

-- ============================================================
-- Row Level Security
-- ============================================================

alter table public.users enable row level security;
alter table public.tasks enable row level security;
alter table public.task_shares enable row level security;
alter table public.task_dependencies enable row level security;
alter table public.comments enable row level security;
alter table public.attachments enable row level security;
alter table public.recurring_rules enable row level security;
alter table public.recurring_task_log enable row level security;

-- users: everyone authenticated can read the roster (needed for avatars/assignee pickers)
create policy users_select_all on public.users
  for select using (auth.role() = 'authenticated');

create policy users_update_self on public.users
  for update using (auth_user_id = auth.uid());

-- tasks
create policy tasks_select on public.tasks
  for select using (public.can_view_task(tasks));

create policy tasks_insert on public.tasks
  for insert with check (auth.role() = 'authenticated');

create policy tasks_update on public.tasks
  for update using (public.can_view_task(tasks));

create policy tasks_delete on public.tasks
  for delete using (
    public.is_super_admin(public.current_app_user_id())
    or owner_id = public.current_app_user_id()
    or space = public.current_app_user_id()
  );

-- task_shares
create policy task_shares_select on public.task_shares
  for select using (
    exists (select 1 from public.tasks t where t.id = task_id and public.can_view_task(t))
  );

create policy task_shares_insert on public.task_shares
  for insert with check (
    exists (select 1 from public.tasks t where t.id = task_id and public.can_view_task(t))
  );

create policy task_shares_delete on public.task_shares
  for delete using (
    exists (select 1 from public.tasks t where t.id = task_id and public.can_view_task(t))
  );

-- task_dependencies
create policy task_dependencies_select on public.task_dependencies
  for select using (
    exists (select 1 from public.tasks t where t.id = task_id and public.can_view_task(t))
  );

create policy task_dependencies_insert on public.task_dependencies
  for insert with check (
    exists (select 1 from public.tasks t where t.id = task_id and public.can_view_task(t))
  );

create policy task_dependencies_delete on public.task_dependencies
  for delete using (
    exists (select 1 from public.tasks t where t.id = task_id and public.can_view_task(t))
  );

-- comments
create policy comments_select on public.comments
  for select using (
    exists (select 1 from public.tasks t where t.id = task_id and public.can_view_task(t))
  );

create policy comments_insert on public.comments
  for insert with check (
    exists (select 1 from public.tasks t where t.id = task_id and public.can_view_task(t))
  );

-- attachments
create policy attachments_select on public.attachments
  for select using (
    exists (select 1 from public.tasks t where t.id = task_id and public.can_view_task(t))
  );

create policy attachments_insert on public.attachments
  for insert with check (
    exists (select 1 from public.tasks t where t.id = task_id and public.can_view_task(t))
  );

create policy attachments_delete on public.attachments
  for delete using (
    exists (select 1 from public.tasks t where t.id = task_id and public.can_view_task(t))
  );

-- recurring_rules (visibility follows the template task)
create policy recurring_rules_select on public.recurring_rules
  for select using (
    exists (select 1 from public.tasks t where t.id = task_template_id and public.can_view_task(t))
  );

create policy recurring_rules_insert on public.recurring_rules
  for insert with check (
    exists (select 1 from public.tasks t where t.id = task_template_id and public.can_view_task(t))
  );

create policy recurring_rules_update on public.recurring_rules
  for update using (
    exists (select 1 from public.tasks t where t.id = task_template_id and public.can_view_task(t))
  );

-- recurring_task_log
create policy recurring_task_log_select on public.recurring_task_log
  for select using (
    exists (
      select 1 from public.recurring_rules r
      join public.tasks t on t.id = r.task_template_id
      where r.id = recurring_rule_id and public.can_view_task(t)
    )
  );

create policy recurring_task_log_insert on public.recurring_task_log
  for insert with check (
    exists (
      select 1 from public.recurring_rules r
      join public.tasks t on t.id = r.task_template_id
      where r.id = recurring_rule_id and public.can_view_task(t)
    )
  );

create policy recurring_task_log_update on public.recurring_task_log
  for update using (
    exists (
      select 1 from public.recurring_rules r
      join public.tasks t on t.id = r.task_template_id
      where r.id = recurring_rule_id and public.can_view_task(t)
    )
  );
