# Versions

Each version is frozen on its own branch and does not move. The working
branch is `claude/check-service-connections-dndoxm`, which is also the
repository's default branch.

| Version | Branch | Commit | What it is |
|---|---|---|---|
| v1 | `claude/v1-demo` | `8572172` | First interactive mockup. Demo data, four-value categories, original layouts. |
| v2 | `claude/v2-demo` | `8a48bc7` | Real task list imported (73 tasks, 38 routines). P1–P4 priorities, ten lanes, the V2 spec deltas, no-sign-in demo build. |
| v3 | `claude/v3-demo` | `031ae1d` | Adds the Archive page, the KPI dashboard, and edit/delete across tasks, notes and comments. |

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

## Deploying

The app runs with no sign-in and no environment variables — importing the
repository into Vercel and deploying is all that is required. The default
branch already points at the newest version, so nothing needs selecting.

Note: none of these versions has been deployed yet. A Vercel project link
was attempted and failed on permissions — the API token used could create
a project but not a deployment.
