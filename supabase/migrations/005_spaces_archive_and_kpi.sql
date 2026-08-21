-- Backing tables for the parts of the v3 design that had nowhere to persist:
-- sticky notes, the notepad, Today's Focus curation, the archive diary,
-- per-day checklist ticks, and the weekly KPI series behind the pulse bar.

create table if not exists stickies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  body text not null,
  tone text not null default 'blue',
  -- Free text as the design writes it ("Today", "Aug 7", "Restored").
  when_label text,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists stickies_user_idx on stickies(user_id, position);

-- One notepad per person, so the person is the key.
create table if not exists notepads (
  user_id uuid primary key references users(id) on delete cascade,
  body text not null default '',
  updated_at timestamptz not null default now()
);

-- Today's Focus is a hand-picked subset of a person's tasks.
create table if not exists focus_picks (
  user_id uuid not null references users(id) on delete cascade,
  task_id uuid not null references tasks(id) on delete cascade,
  position int not null default 0,
  created_at timestamptz not null default now(),
  primary key (user_id, task_id)
);

-- The archive is a diary of everything finished or dismissed, not only tasks,
-- so it stores its own text rather than pointing at a row that may be gone.
create table if not exists archive_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  kind text not null check (kind in ('task', 'sticky', 'note', 'routine')),
  body text not null,
  meta text,
  created_at timestamptz not null default now()
);
create index if not exists archive_user_idx on archive_entries(user_id, created_at desc);

-- A recurring checklist item is ticked per day, so completion is a date and
-- not a flag on the template -- otherwise yesterday's tick hides today's work.
create table if not exists checklist_ticks (
  template_id uuid not null references tasks(id) on delete cascade,
  on_date date not null,
  completed_at timestamptz not null default now(),
  primary key (template_id, on_date)
);

-- The weekly KPI series. Keyed by the definition's id from the design and the
-- Monday of its week, so re-entering a value overwrites rather than appends.
-- Value is null when a week was skipped, which is not the same as 0.
create table if not exists kpi_entries (
  kpi_key text not null,
  week_start date not null,
  value numeric,
  updated_at timestamptz not null default now(),
  primary key (kpi_key, week_start)
);

create table if not exists kpi_notes (
  kpi_key text primary key,
  note text not null default '',
  updated_at timestamptz not null default now()
);

alter table stickies enable row level security;
alter table notepads enable row level security;
alter table focus_picks enable row level security;
alter table archive_entries enable row level security;
alter table checklist_ticks enable row level security;
alter table kpi_entries enable row level security;
alter table kpi_notes enable row level security;

-- Matches the existing demo_open_* policies from migration 004: sign-in is off
-- for the testing period. These are dropped together with those when auth
-- comes back on, and replaced by owner-scoped policies.
do $$
declare t text;
begin
  foreach t in array array[
    'stickies', 'notepads', 'focus_picks', 'archive_entries',
    'checklist_ticks', 'kpi_entries', 'kpi_notes'
  ] loop
    execute format(
      'create policy demo_open_%1$s on %1$I for all using (true) with check (true)', t
    );
  end loop;
end $$;
