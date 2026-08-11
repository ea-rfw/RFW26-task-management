# RFW Team Dashboard — Build Spec

## 1. Overview
An internal task-management web app for a 5-person team (Nataly, Jean, Eulanne,
Heather, Arlene) supporting Responder First Wellness and Nataly's other
ventures. Purpose: give everyone a clear, low-overwhelm view of what's
pressing *today* and *this week*, without exposing patient/HIPAA-protected
work. Built with Next.js, deployed on Vercel, data in Supabase (Postgres +
Auth + Storage), repo on GitHub.

**Design tone:** soft pastel, rounded cards, friendly illustrated avatars,
progress rings/streaks — closer to the "Pastel dashboard" and "Kiditorial"
references than a stark enterprise SaaS tool. Each team member gets an
assigned accent color used consistently across avatars, task chips, and
calendar entries (e.g. Jean = purple, Eulanne = blue, Nataly = green).

## 2. Navigation
Left nav pane, three top-level pages, each its own route:
- **Dashboard** — default landing page on login
- **Team view**
- **My space** — this is the individual-space page; it's context-aware, so
  it always shows *the logged-in user's own* board (with Super Admins able
  to switch into someone else's space per their access level — see below)

## 3. Users & access levels
Five accounts, Google OAuth via Supabase Auth (Arlene will need a Workspace
email set up before she can log in).

- **Nataly** — Super Admin. Full visibility into Dashboard, Team View, and
  *every* individual space (including Jean's) — she doesn't always know
  where things stand across the team, so seeing everyone's board gives her
  that context.
- **Jean** — Super Admin (creator). Same full visibility as Nataly,
  including Nataly's Business/Personal/Legal boards — as EA, Jean needs to
  stay on top of everything, legal included.
- **Eulanne** — Standard: Dashboard, Team View, and only her own
  individual space.
- **Heather** — Standard: same as Eulanne.
- **Arlene** — Standard: same as Eulanne.

## 4. Data model (starting tables)

**users**
`id, name, email, role, avatar_color, avatar_url`

**tasks**
`id, title, description, category (business | personal | legal | household),
owner_id (creator), assignee_id, status (todo | in_progress | blocked | stuck |
done), priority (low | medium | high | asap), est_time_minutes, brain_power
(1–5), due_date, visibility (team | shared | private), space (which
individual's board it lives in, nullable if team-only), created_at,
completed_at`

**task_shares** (many-to-many — who a "shared" task is visible to)
`task_id, user_id`

**task_dependencies**
`task_id, blocked_by_task_id`
→ powers the "can't cancel BioTE until we find a new supplier" chains

**comments**
`id, task_id, user_id, body, created_at`

**attachments**
`id, task_id, uploaded_by, file_url (Supabase Storage), file_name, created_at`

**recurring_rules**
`id, task_template_id, frequency (daily | weekly | monthly), day_of_week /
day_of_month, next_due_date`
→ generates task instances; keep a log of skipped/missed instances for
pattern tracking later

## 5. Visibility rules (enforce via Supabase RLS)
Kept simple, driven by *where a task lives* rather than a separate field:
- **Team tasks** (added from Team View) — visible to everyone.
- **Individual-space tasks** — private to that space (owner + the two Super
  Admins) by default. If tagged to someone else (e.g. Nataly tags Arlene on
  a household task), it also appears in that person's space.
- **Unassigned bucket** — a holding lane in Team View for tasks with no
  owner yet (e.g. something Nataly thinks of mid-thought, to be triaged at
  the next team meeting). Visible to everyone; sits at the top until
  claimed and assigned.
- No patient/clinical data or HIPAA-protected content ever enters this tool.

## 6. Views

### Main Dashboard (landing page, per logged-in user)
- "Today" strip — anything assigned to *me* that's due today or overdue,
  regardless of which space it lives in
- Below the day's real tasks, stack four lighter-weight sections, in this
  order:
  1. **Recurring items due today** — pulled from each user's
     `recurring_rules` (e.g. Nataly's daily "Breakfast cats and dog").
     Lighter visual treatment than real tasks — checkbox + cadence tag
     only, no priority chips, since these aren't prioritized against each
     other.
  2. **Quick wins** — an actual list of the tasks behind the "Low-effort
     wins" stat card (brain_power 1–2, assigned to me), framed as
     optional/spare-capacity rather than another obligation.
  3. **Needs sorting** — a single-line nudge (not a full list) linking to
     any of the user's own quick-add items in My Space that still have no
     category/priority set.
  4. **Completed today** — strikethrough recap of what's already been
     finished today, feeding the streak counter.
- Small badge on any today-task card where that task itself blocks another
  task (via `task_dependencies`) — e.g. "2 people waiting on this" — so she
  sees not just what's due, but what she's the holdup on.
- "This week" strip — a compact weekly view, not a full calendar
- Quick action: "+ New Task" button, always accessible
- Completing a task should feel good — a small celebratory animation/confetti
  and a visible streak counter (matches the reference image's "7 day streak"
  element), not just a checkbox ticking off

### Team View
- Shared board — everyone's team-visibility tasks in one place
- Color-coded avatar per assignee
- **Default grouping is by priority** (P1 Urgent / P2 High / P3 Medium / P4
  Low swim lanes), tasks drag-reorderable within a lane. This directly
  fixes the problem from the meeting where a genuine priority-1 item ended
  up buried under lower-priority items when everything was sorted flat.
  Category becomes a colored tag/chip on each card plus a filter, with a
  toggle to regroup by category or assignee when that's more useful.
- **Unassigned** lane sits at the top, holding tasks with no owner yet.
- "+ New Task" opens a modal: title, description, assignee, category,
  priority, est. time — mirrors Nataly's existing Google Sheet columns.
  **Brain Power** (1–5) only appears as a field when the assignee is
  Nataly, since it's specifically her framework for gauging capacity.
- Calendar/timeline view (Gantt-style, not Kanban) showing task duration,
  assignee, and dependency lines — so a chain like "find supplier → get
  pricing → cancel BioTE" is visible as one connected thread instead of
  three scattered tickets. **Dependency chains are named as a group**
  (e.g. "Exam-table paper switch · 3 linked tasks") with step numbers
  (1 of 3, 2 of 3...) rather than just a raw blocked-by pointer — cleaner
  than the original plan, worth keeping this as the standard pattern.
- **Reassignment**: anyone can reassign any team-visible task to anyone.
  Every reassignment or field change is auto-logged as a comment, so the
  comment thread doubles as a paper trail.
- Clicking a task opens **Task Detail**: full description, status,
  dependency chain, comment thread (auto-timestamped, everyone can comment
  or attach files regardless of who it's assigned to)

### My Space
Common elements across everyone: a **Sticky board** (short jot-it notes,
pulled off when handled), a **Notepad** (freeform longer-form text box,
"anything that doesn't fit on a sticky"), a mini **Calendar** with a
"Coming up" list, and a quick-add **Today** list — the full, unfiltered set
of whatever's due today from any source (team-assigned, shared, or
personal).

- **Nataly & Jean (Super Admins)** — additionally get **Today's Focus**: a
  day-type toggle (Appointment day / Regular day / Deep work day) that sets
  a rough capacity target (e.g. ~2h30m on an appointment day vs. ~5h on a
  regular day), a progress bar showing hours + total brain power committed
  against that target, and a **Curate** button. Today's Focus is a
  hand-picked *subset* of the full Today list — what she's actually
  planning to tackle given the kind of day it is, not everything technically
  due. Both Nataly and Jean should have the full Today list underneath
  Today's Focus, exactly mirrored between the two.
  - **Nataly**: 4 tabs — Business, Personal, Legal, Household. Legal is
    visually distinct but visible to Jean per her access level.
  - **Jean**: 3 tabs — Business, Technical, Personal. No Legal or
    Household tabs (matches her narrower scope).
- **Eulanne & Heather (Standard)** — no Today's Focus/capacity layer, just
  the common elements above plus a **My tasks** gallery/list at the bottom
  (filterable: All / From the team / My own) showing every task assigned to
  them regardless of source.
- **Arlene (Standard)** — same as Eulanne/Heather, plus **Recurring
  checklists** (Daily / Weekly / Monthly, household + office) pinned at
  the top above Today. Checking something off doesn't require same-day
  timing — see recurring rules below.

**Open question, not yet decided:** the "parent task with informal
sub-items" idea (e.g. a personal task broken into create/draft/schedule)
— still undecided whether this needs an actual checklist-inside-a-task
feature, or whether people just create separate small tasks in their own
space without special nesting support. Revisit once it comes up again.

### Filters worth building in early
- "Low brain power" toggle — surfaces only 1–2 brain-power tasks, useful on
  low-capacity days (this is exactly why the column exists)
- "Blocked" view — shows tasks currently waiting on a dependency, with the
  blocking task named inline

## 7. Recurring tasks & alerts
- Daily/weekly/monthly items generate a due instance automatically
- In-app alert/badge when something's due; reassign or reschedule inline
- No hard same-day deadline — if someone forgets, they can go back and
  check off a past instance late; missed instances stay logged (not
  silently deleted) so patterns are visible over time

## 8. Suggested build phases
**Phase 1 (MVP):** auth, users, task CRUD, Team View, individual spaces,
basic dashboard (today/this week), comments.
**Phase 2:** dependencies + calendar/timeline view, attachments, recurring
tasks + alerts, brain-power filter.
**Phase 3:** streaks/celebration polish, activity history on recurring
tasks, (optional) Google Chat notification hooks.

## 9. Decisions locked in
- Nataly's legal board is visible to Jean (Super Admin), not just Nataly.
- Anyone can reassign a team-visible task to anyone; changes are logged as
  comments automatically.
- Blocked tasks show greyed-out in views with the blocking task named
  inline, rather than disappearing.
- Comment/attach permissions are open to everyone on team tasks and within
  a person's own individual space.
- Auth confirmed via Google Workspace OAuth for all 5 (Arlene needs an
  account created).

**Remaining before Phase 1:** get Arlene set up with a Workspace email so
she can be added as a Supabase Auth user.

## 10. Feature backlog (confirmed, not yet built)
**Layout principle: attach to an existing surface, don't create a new
panel.** Each item below names where it attaches.

- **Weekly business pulse** — patients seen, revenue collected, no-show
  rate. Attaches as one collapsed summary line on Team Overview
  ("This week: 23 patients · $6.4k · 8.7% no-show"), expandable, not a
  standing chart panel. Automates the Friday CEO-dashboard ritual Nataly
  currently does by hand.
- **Team workload balance** — total open tasks/estimated hours per
  person this week. Attaches as one more compact row inside the existing
  "Where each lane stands" block on Team Overview, not a new section.
- **Escalation contact on blocked/stuck items** — the Escalation column
  data (Nick, Eric, Chase Bank, etc.). Attaches inline inside the existing
  "Waiting on someone" entries and blocked cards — not a new panel.
- **Promote sticky note → real task** — one click turns a jotted sticky
  into an actual task. Attaches as a small hover icon on the existing
  sticky note itself.
- **Sub-bullets field on a task** — resolves the earlier open question
  about personal task breakdowns (e.g. "create content / draft copy /
  schedule" under one parent). Attaches as a plain multi-line field inside
  the existing Task Detail window — no separate per-line status tracking.
- **License-required badge/filter** — surfaces "Requires NP License?"
  from the Business tasks sheet. Attaches as a small icon on the card,
  plus a 4th toggle alongside the existing Blocked / Low effort / Hide
  done row — not a new filter section.
- **Bulk actions on Unassigned** — select multiple and assign/prioritize
  in one pass, for the weekly Monday triage meeting. Attaches as a
  "select" toggle that only appears inside the existing Unassigned lane.
