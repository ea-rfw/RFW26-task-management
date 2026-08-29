# Versions

Each version is frozen on its own branch and does not move. The working branch
is `claude/check-service-connections-dndoxm`, which is also the repository's
default branch.

| Version | Branch | Commit | What it is |
|---|---|---|---|
| v1 | `claude/v1-demo` | `8572172` | First interactive mockup. Demo data, four-value categories, original layouts. |
| v2 | `claude/v2-demo` | `8a48bc7` | Real task list imported (73 tasks, 38 routines). P1–P4 priorities, ten lanes, the V2 spec deltas, no-sign-in demo build. |
| v3 | `claude/v3-demo` | `031ae1d` | Adds the Archive page, the KPI dashboard, and edit/delete across tasks, notes and comments. |

v1–v3 are mockups: one HTML file with its data hardcoded, resetting on
refresh. The working branch is the real application — the same design running
on Supabase, with sign-in and saved changes.

## Looking at a version

```sh
git fetch origin claude/v2-demo

# just the walkthrough from that version
git show claude/v2-demo:design/rfw-task-space-mockup.html > v2.html

# or the whole tree
git checkout claude/v2-demo

# what changed between two versions
git diff claude/v2-demo claude/v3-demo -- design/rfw-task-space-mockup.html
```

## How the app is built

`design/rfw-task-space-mockup.html` is the design of record. It holds the
stylesheet, the shell markup and all of the render logic.
`scripts/build-engine.py` lifts those three blocks out verbatim and writes
`src/styles/rfw.css` and `src/app/rfw-engine.js`.

**Change the design in the mockup, then regenerate — never edit the generated
files.** They carry a header saying so. Rebuilding by hand in React is what
made the deployed app drift away from the approved design once already.

```sh
python3 scripts/build-engine.py
```

Only the mockup's data block is meant to differ in the app:
`src/lib/data/engine-data.ts` replaces it with real Supabase rows.

## Losing nothing

Two halves, and both are needed:

- **the code** is this repository
- **the content** — every task, comment and archive entry — lives only in
  Supabase, and is copied to `backup/database-snapshot.json`

Redeploying restores the first. Nothing restores the second except that
snapshot, so refresh it after any week of real use. See `backup/README.md`.

## Deploying

Deployed at https://task-management-4wbb.vercel.app.

No environment variables are needed: the Supabase URL and anon key are
compiled in, with `process.env` taking precedence if set.

If the Vercel project is not linked to this repository, pushes do **not**
deploy — the project has to be re-imported, or `npx vercel --prod` run by hand
each time. Check Vercel → Project → Settings → Git.
