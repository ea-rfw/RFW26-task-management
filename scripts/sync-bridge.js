/* ============================================================
   PERSISTENCE BRIDGE

   Appended inside bootRfw() by scripts/build-engine.py. It is app
   infrastructure rather than design, which is why it lives here and not in
   the mockup: opened on its own, the mockup gets no `persist` and behaves
   exactly as before, resetting on refresh.

   The engine mutates its own arrays and re-renders, as the design wrote it.
   Calling out from each of the thirty-odd mutation sites would mean editing
   the carried-over logic in thirty places and missing one the moment the
   design changes. Instead the state is snapshotted after every interaction
   and diffed against the last saved copy, so only entities that actually
   changed are sent. That also keeps five people editing at once from
   clobbering each other: nobody writes a row they did not touch.
   ============================================================ */
const persist = live && live.persist;

if (persist) {
  const clone = (v) => JSON.parse(JSON.stringify(v));

  /* Tasks are keyed by database id. A task created in the browser has no id
     yet, so it is keyed by its temporary integer until the server returns
     one. */
  const keyOf = (t) => t.dbId || "new:" + t.id;

  /* These are the engine's field names, not the database's. A name that is
     not on a task reads as undefined on both sides of the diff, so it never
     registers a change and the edit is lost without any error. */
  const TASK_FIELDS = [
    "title", "lane", "pri", "status", "due", "dueISO", "who", "rank",
    "desc", "subs", "est", "bp", "space", "license", "unsorted",
  ];

  function snapTasks() {
    const out = {};
    TASKS.forEach((t) => {
      const row = { id: t.id, co: (t.co || []).join(",") };
      TASK_FIELDS.forEach((f) => { row[f] = t[f] === undefined ? null : t[f]; });
      out[keyOf(t)] = row;
    });
    return out;
  }

  /* Comments are held under the engine's integer task id, which means nothing
     to the database — re-key them by database id while snapshotting. */
  function snapComments() {
    const byDb = {};
    Object.keys(COMMENTS).forEach((engineId) => {
      const t = TASKS.find((x) => String(x.id) === String(engineId));
      if (t && t.dbId) byDb[t.dbId] = COMMENTS[engineId];
    });
    return byDb;
  }

  /* Routines are keyed the same way tasks are: by database id once the row
     exists, and by the temporary id the browser invented until then. */
  const ROUTINE_FIELDS = ["t", "lane", "space", "who", "freq", "every", "dow", "dom"];

  function snapRoutines() {
    const out = {};
    (typeof ROUTINES === "undefined" ? [] : ROUTINES).forEach((r) => {
      const row = {};
      ROUTINE_FIELDS.forEach((f) => { row[f] = r[f] === undefined ? null : r[f]; });
      out[r.id] = row;
    });
    return out;
  }

  const snapshot = () => clone({
    tasks: snapTasks(),
    routines: snapRoutines(),
    comments: snapComments(),
    stickies: STICKIES,
    notepads: NOTEPADS,
    focus: FOCUS,
    archive: ARCHIVE,
    checklists: CHECKLISTS,
    kpiEntries: KPI_ENTRIES,
    kpiNotes: KPI_NOTES,
  });

  let saved = snapshot();

  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  function diff(prev, next) {
    const ops = [];

    /* ---- tasks ---- */
    Object.keys(next.tasks).forEach((key) => {
      const now = next.tasks[key];
      const was = prev.tasks[key];
      if (!was) {
        ops.push({ op: "task.create", tempKey: key, fields: now });
        return;
      }
      const changed = {};
      Object.keys(now).forEach((f) => {
        if (f !== "id" && !same(now[f], was[f])) changed[f] = now[f];
      });
      if (Object.keys(changed).length) {
        ops.push({ op: "task.update", id: key, fields: changed });
      }
    });
    Object.keys(prev.tasks).forEach((key) => {
      if (!next.tasks[key] && !key.startsWith("new:")) {
        ops.push({ op: "task.delete", id: key });
      }
    });

    /* ---- routines ----
       The tick lives on the checklist row and travels as `checklists.set`;
       what moves here is the routine itself — its name, its owners and the
       schedule. Splitting them that way means ticking something off never
       rewrites its rule. */
    Object.keys(next.routines).forEach((id) => {
      const now = next.routines[id];
      const was = prev.routines[id];
      const rule = { freq: now.freq, every: now.every, dow: now.dow, dom: now.dom };
      if (!was) {
        ops.push({ op: "routine.create", tempKey: id, title: now.t, lane: now.lane, space: now.space, who: now.who, rule });
        return;
      }
      if (!same(now, was)) {
        ops.push({ op: "routine.update", id, title: now.t, lane: now.lane, space: now.space, who: now.who, rule });
      }
    });
    Object.keys(prev.routines).forEach((id) => {
      if (!next.routines[id] && !id.startsWith("rnew:")) {
        ops.push({ op: "routine.delete", id });
      }
    });

    /* ---- comments, per task ---- */
    Object.keys(next.comments).forEach((taskId) => {
      if (!same(next.comments[taskId], prev.comments[taskId])) {
        ops.push({ op: "comments.set", taskId, list: next.comments[taskId] });
      }
    });

    /* ---- per-person collections ----
       Small enough to replace wholesale, and scoped to one person, so a
       replacement can't disturb anyone else's rows. */
    [["stickies", "stickies.set"],
     ["archive", "archive.set"], ["checklists", "checklists.set"]]
      .forEach(([bucket, op]) => {
        Object.keys(next[bucket]).forEach((who) => {
          if (!same(next[bucket][who], prev[bucket][who])) {
            /* A finished task is its own archive record, rebuilt on load, so
               those entries are never written back. */
            const list = bucket === "archive"
              ? (next[bucket][who] || []).filter((a) => !a.derived)
              : next[bucket][who];
            ops.push({ op, who, list });
            /* A checklist item added here is a new routine, and carries the
               schedule the person chose. It has no row yet, so it is sent as
               its own operation rather than as a tick. */
            if (bucket === "checklists") {
              (next[bucket][who] || []).forEach((group) => {
                (group.items || []).forEach((item) => {
                  if (!item.dbId && item.rule) {
                    ops.push({ op: "routine.create", who, title: item.t, group: group.title, rule: item.rule });
                  }
                });
              });
            }
          }
        });
      });

    /* Today's Focus holds the engine's integer ids, which mean nothing to the
       database — resolve them to real rows before sending. */
    Object.keys(next.focus).forEach((who) => {
      if (!same(next.focus[who], prev.focus[who])) {
        const taskIds = (next.focus[who] || [])
          .map((n) => (TASKS.find((t) => t.id === n) || {}).dbId)
          .filter(Boolean);
        ops.push({ op: "focus.set", who, taskIds });
      }
    });

    Object.keys(next.notepads).forEach((who) => {
      if (next.notepads[who] !== prev.notepads[who]) {
        ops.push({ op: "notepad.set", who, body: next.notepads[who] });
      }
    });

    /* ---- KPI ---- */
    Object.keys(next.kpiEntries).forEach((k) => {
      if (!same(next.kpiEntries[k], prev.kpiEntries[k])) {
        ops.push({ op: "kpi.set", key: k, series: next.kpiEntries[k] });
      }
    });
    Object.keys(next.kpiNotes).forEach((k) => {
      if (next.kpiNotes[k] !== prev.kpiNotes[k]) {
        ops.push({ op: "kpiNote.set", key: k, note: next.kpiNotes[k] });
      }
    });

    return ops;
  }

  let timer = null;
  let inFlight = false;
  let dirtyAgain = false;

  async function flush() {
    if (inFlight) { dirtyAgain = true; return; }
    const next = snapshot();
    const ops = diff(saved, next);
    if (!ops.length) return;

    inFlight = true;
    setSaving("saving");
    try {
      const result = await persist(ops);
      /* Adopt the ids the server assigned, so the next diff sees these as
         existing rows rather than creating them again. */
      if (result && result.created) {
        Object.keys(result.created).forEach((tempKey) => {
          const id = result.created[tempKey];
          /* Routines and tasks both arrive keyed by their temporary id; the
             prefix is what tells them apart. */
          if (tempKey.startsWith("rnew:")) {
            const r = (typeof ROUTINES === "undefined" ? [] : ROUTINES)
              .find((x) => x.id === tempKey);
            if (!r) return;
            r.id = id;
            /* The checklist row is the one that carries the tick, so it needs
               the real id too or the first tick would create a second row. */
            (r.who || []).forEach((who) => {
              ((typeof CHECKLISTS === "undefined" ? {} : CHECKLISTS)[who] || [])
                .forEach((g) => (g.items || []).forEach((i) => { if (i.t === r.t) i.dbId = id; }));
            });
            return;
          }
          const engineId = Number(tempKey.slice(4));
          const t = TASKS.find((x) => x.id === engineId);
          if (t) t.dbId = id;
        });
      }
      saved = snapshot();
      setSaving(result && result.error ? "error" : "saved");
      if (result && result.error) console.error("save failed:", result.error);
    } catch (err) {
      /* Leave `saved` alone so the same change is retried on the next edit
         rather than being silently dropped. */
      setSaving("error");
      console.error("save failed:", err);
    } finally {
      inFlight = false;
      if (dirtyAgain) { dirtyAgain = false; schedule(); }
    }
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(flush, 600);
  }

  /* A visible save state, because silent failure on a shared task list is
     worse than an ugly badge. */
  function setSaving(state) {
    let el = document.getElementById("saveState");
    if (!el) {
      el = document.createElement("div");
      el.id = "saveState";
      el.className = "save-state";
      document.body.appendChild(el);
    }
    el.dataset.state = state;
    el.textContent = state === "saving" ? "Saving…"
      : state === "error" ? "Not saved — check your connection"
      : "Saved";
    el.classList.toggle("is-visible", state !== "saved");
    if (state === "saved") {
      el.classList.add("is-visible");
      clearTimeout(el._hide);
      el._hide = setTimeout(() => el.classList.remove("is-visible"), 1400);
    }
  }

  /* "blur" matters as much as the rest: some fields -- the task description
     and its sub-steps -- are only committed to the task when focus leaves
     them, and without it the change sat unsaved until something else
     happened to trigger a flush. */
  ["click", "input", "change", "keyup", "drop", "blur"].forEach((evt) =>
    document.addEventListener(evt, schedule, true)
  );
  /* Don't lose an edit that is still inside the debounce window. */
  window.addEventListener("beforeunload", () => {
    if (timer) { clearTimeout(timer); flush(); }
  });
}
