# Design mockups

## `rfw-task-space-mockup.html` — v1

A self-contained interactive mockup of the RFW Task Space. Open it directly in a
browser; there is no build step and no network dependency.

**This is a design study, not the application.** It has no database connection.
State lives in browser memory only, so anything you change in it — ticking a task,
editing a field, curating someone's day — resets on refresh. Its purpose is to
settle layout, interaction, and vocabulary before the real pages get built.

Contents: Dashboard, Team (Overview + Tasks tabs), and all five My Space layouts,
driven by 37 sample tasks.

The **"View as"** control in the top right is a review tool for stepping through
each person's view without signing in as them. It is not part of the real app.

### Reverting to this version

V1 is frozen on the branch `claude/v1-demo`, which points at commit `8572172`
and does not move. (A `v1-demo` tag would be the usual choice, but tag pushes
are rejected by this repo's automation credentials, so a branch holds the
pointer instead.)

```sh
git fetch origin claude/v1-demo

# just the mockup, dropped next to the current one
git show claude/v1-demo:design/rfw-task-space-mockup.html > mockup-v1.html

# or the whole tree at v1
git checkout claude/v1-demo

# see what changed since
git diff claude/v1-demo -- design/rfw-task-space-mockup.html
```

To make v1 the current mockup again on your working branch:

```sh
git checkout claude/v1-demo -- design/rfw-task-space-mockup.html
git commit -m "Revert mockup to v1"
```
