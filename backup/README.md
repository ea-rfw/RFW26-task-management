# Backup

`database-snapshot.json` is a point-in-time copy of everything the team has
entered. The repository holds the *code*; this holds the *content*. Losing the
Supabase project without one of these loses the task list, and no amount of
redeploying brings it back.

## What is in it

Every row of `users`, `tasks` (real and recurring templates), `task_assignees`,
`task_shares`, `task_dependencies`, `recurring_rules`, `checklist_ticks`,
`comments`, `stickies`, `notepads`, `focus_picks`, `archive_entries`,
`kpi_entries` and `kpi_notes`, with their real ids so relationships survive a
restore.

Passwords are **not** in here. They live in `auth.users`, and migration
`011_password_accounts.sql` recreates the five accounts from scratch.

## Refreshing it

`.github/workflows/backup.yml` does this nightly and commits the result only
when something changed. It needs one repository secret, `SUPABASE_DB_URL`
(Supabase → Project Settings → Database → Connection string, the pooler URI
with the password filled in), under Settings → Secrets and variables →
Actions. Without it the workflow fails loudly rather than committing nothing.

The export is checked before it is kept: too small, unparseable, or missing
any of `users`, `tasks`, `task_assignees` or `recurring_rules` and the run
fails with the old snapshot untouched. Overwriting a good backup with a
truncated one is worse than not running at all.

To take one by hand — the first time, or to confirm the query — run
`scripts/snapshot.sql` in the Supabase SQL editor and save the single returned
value over `database-snapshot.json`.

Worth doing after any week of real use, and before any migration that changes
the shape of the data.

**A migration that adds a column has to be added to `scripts/snapshot.sql` as
well.** The query names its columns rather than selecting `*`, so a new one is
simply absent from the next snapshot — and absent silently, which is the worst
way for a backup to be wrong. This has already happened once: `unsorted`,
`every_n`, `has_access`, `task_shares` and `checklist_ticks` were all live for
a while before the export knew about them.

## Restoring

Into an empty project:

1. Run `supabase/migrations/*.sql` in order. That rebuilds the schema, the
   policies and the five sign-in accounts.
2. Load the snapshot with `scripts/restore.mjs`, which inserts each table in
   dependency order and preserves ids.

The order matters: `tasks` references `users`, and `task_assignees`,
`task_shares`, `task_dependencies` and `recurring_rules` all reference
`tasks`. `checklist_ticks` references the recurring templates, so it is
loaded after them.
