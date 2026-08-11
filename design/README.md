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

This state is tagged `v1-demo`.

```sh
git show v1-demo:design/rfw-task-space-mockup.html > mockup-v1.html   # just the file
git checkout v1-demo                                                  # the whole tree
```
