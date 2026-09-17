import { loadBoard, type Board } from "@/lib/data/queries";
import { getSignedInUser } from "@/lib/data/acting-user";
import type { AppUser } from "@/types/db";
import { zonedISO, addDays, mondayOf, dayOfMonth, monthOf, TIME_ZONE } from "@/lib/time";

/* Shapes Supabase rows into the exact structures the v3 engine reads.
   The engine is carried over verbatim from the approved design, so this
   adapter bends to it rather than the other way round. */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
                "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Dates are the practice's, in Los Angeles — never the server's. */
const localISO = zonedISO;

/** The engine renders dates as "Aug 30". */
function fmtDue(iso: string | null): string | undefined {
  if (!iso) return undefined;
  const [, m, d] = iso.split("-").map(Number);
  if (!m || !d) return undefined;
  return `${MONTHS[m - 1]} ${d}`;
}

/** Day-of-month, but only for the current month — the distribution chart lays
    out one month at a time, as in the design. */
function dayInThisMonth(iso: string | null, now: Date): number | undefined {
  if (!iso) return undefined;
  return monthOf(iso) === monthOf(zonedISO(now)) ? dayOfMonth(iso) : undefined;
}

/** The engine stores estimates as "1h 30m" and parses them with a regex, so
    minutes from the database have to be rendered back into that form. */
function fmtEst(mins: number | null): string | undefined {
  if (!mins) return undefined;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
}

/* The engine's status vocabulary predates the database's. */
const STATUS_TO_ENGINE: Record<string, string> = {
  todo: "todo",
  in_progress: "progress",
  blocked: "blocked",
  stuck: "stuck",
  done: "done",
};

/** People are keyed by slug ("nataly"), which is also what the CSS colour
    classes and every `who` reference in the engine expect. */
const slugOf = (u: AppUser) => u.name.trim().toLowerCase().split(/\s+/)[0];

/* Which My Space layout each person gets. The design gives the two Super
   Admins tabbed spaces and everyone else the simpler workspace; Nataly is the
   only one who plans against brain power. */
const LAYOUTS: Record<string, { layout: string; tabs?: string[]; brainPower?: boolean }> = {
  nataly: { layout: "tabs", tabs: ["Business", "Personal", "Legal", "Household"], brainPower: true },
  jean:   { layout: "tabs", tabs: ["Business", "Technical", "Personal"] },
};

/* The week strip runs Monday to Sunday around today. The design's own copy is
   pinned to a fixed week, so it has to be regenerated or the day panel looks
   up a date that isn't in the strip. */
function weekAround(now: Date) {
  const NAMES = [
    ["Mon", "Monday"], ["Tue", "Tuesday"], ["Wed", "Wednesday"], ["Thu", "Thursday"],
    ["Fri", "Friday"], ["Sat", "Saturday"], ["Sun", "Sunday"],
  ];
  const today = zonedISO(now);
  const monday = mondayOf(today);
  return NAMES.map(([name, full], i) => {
    const iso = addDays(monday, i);
    return {
      name, full, num: dayOfMonth(iso), iso,
      ...(iso === today ? { today: true } : {}),
    };
  });
}

/** The Monday of the week containing `d`, as a Los Angeles calendar date. */
const weekStart = (d: Date) => mondayOf(zonedISO(d));

/* Completions this week against last week, and the run of consecutive days
   with at least one completion. The design shipped these as fixed numbers in
   the markup, which would have shown the team invented figures. */
function computeStats(tasks: { status: string; completed_at: string | null }[], now: Date) {
  const thisWeek = weekStart(now);
  const lastWeek = addDays(thisWeek, -7);

  /* Completions are instants; which week they land in is a Los Angeles
     question, so each is reduced to its zoned calendar date first. */
  const done = tasks
    .filter((t) => t.status === "done" && t.completed_at)
    .map((t) => ({ iso: zonedISO(new Date(t.completed_at!)), at: t.completed_at! }));

  const inRange = (from: string, to: string) =>
    done.filter((d) => d.iso >= from && d.iso < to).length;

  const doneWeek = inRange(thisWeek, addDays(thisWeek, 7));
  const prior = inRange(lastWeek, thisWeek);

  /* The task import stamped every already-finished task with the same
     completed_at, so the prior week looks like a burst of work that never
     happened. Several completions sharing one instant is backfill, not
     history, and comparing against it would invent a trend. */
  const priorInstants = new Set(
    done.filter((d) => d.iso >= lastWeek && d.iso < thisWeek).map((d) => d.at)
  );
  const priorIsBackfill = prior > 1 && priorInstants.size === 1;
  const hasHistory = done.some((d) => d.iso < thisWeek) && !priorIsBackfill;

  const days = new Set(done.map((d) => d.iso));
  let streak = 0;
  let cursor = zonedISO(now);
  /* Today not being done yet shouldn't read as a broken streak. */
  if (!days.has(cursor)) cursor = addDays(cursor, -1);
  while (days.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }

  return { doneWeek, doneDelta: hasHistory ? doneWeek - prior : null, overdue: 0, streak };
}

/* An instant, with the time of day, in Los Angeles. The activity log is a
   paper trail: a day-only stamp cannot tell two edits on the same day apart,
   and it is what let a wrong date sit there unnoticed. */
const CLOCK = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit",
});

function fmtInstant(at: string, now: Date): string {
  const when = new Date(at);
  const day = zonedISO(when);
  const today = zonedISO(now);
  const clock = CLOCK.format(when);
  if (day === today) return `Today, ${clock}`;
  if (day === addDays(today, -1)) return `Yesterday, ${clock}`;
  return `${MONTHS[Number(day.slice(5, 7)) - 1]} ${dayOfMonth(day)}, ${clock}`;
}

/** Relative wording for the archive and comment threads, as the design writes
    it: recent entries read as "Today"/"Yesterday", older ones as a date. */
function fmtWhen(at: string, now: Date): string {
  const day = zonedISO(new Date(at));
  const today = zonedISO(now);
  if (day >= today) return "Today";
  if (day === addDays(today, -1)) return "Yesterday";
  return `${MONTHS[Number(day.slice(5, 7)) - 1]} ${dayOfMonth(day)}`;
}

/* The KPI definitions the design ships, by id. Kept here so a KPI that has
   never been recorded still gets an empty series to type into. */
/* Lane labels, matching the design's own. */
const LANE_LABELS: Record<string, string> = {
  admin: "Admin", legal: "Legal", compliance: "Compliance", financial: "Financial",
  practice: "Practice", supplements: "Supplements", marketing: "Marketing",
  technical: "Technical", non_profit: "Non-profit", personal: "Personal",
  household: "Household",
};

const KPI_IDS = [
  "patients", "newpat", "refcontact", "reffollow", "refconv", "gross",
  "claims", "noshows", "noshowrate", "daystoappt", "reviews",
];

/** The five most recent Mondays, oldest first. */
function recentWeeks(now: Date, count = 5): string[] {
  const monday = weekStart(now);
  return Array.from({ length: count }, (_, i) => addDays(monday, -(count - 1 - i) * 7));
}

/* The weekly KPI series, and the three figures the Team pulse bar shows.
   Both were fixed numbers in the design; an invented revenue figure on a
   clinic dashboard is worse than a blank one. */
function buildKpi(board: Board, now: Date) {
  const weeks = recentWeeks(now);
  /* recentWeeks already returns Los Angeles calendar dates. */
  const keys = weeks;

  const byKey = new Map<string, Map<string, number | null>>();
  board.kpiEntries.forEach((e) => {
    const row = byKey.get(e.kpi_key) ?? new Map();
    row.set(e.week_start, e.value);
    byKey.set(e.kpi_key, row);
  });

  /* Every KPI gets a series, even one nobody has entered yet: the design's
     entry field writes into an existing series and silently does nothing when
     there isn't one, so a fresh database would have an unusable KPI page. */
  const KPI_ENTRIES: Record<string, (number | null)[]> = {};
  KPI_IDS.forEach((id) => {
    const row = byKey.get(id);
    KPI_ENTRIES[id] = keys.map((k) => (row?.has(k) ? row.get(k)! : null));
  });

  const KPI_NOTES: Record<string, string> = {};
  board.kpiNotes.forEach((n) => { KPI_NOTES[n.kpi_key] = n.note; });

  const at = (key: string, back = 0) => {
    const series = KPI_ENTRIES[key];
    const v = series?.[series.length - 1 - back];
    return typeof v === "number" ? v : null;
  };

  /* An em dash reads as "not recorded", which is the truth until someone
     enters the week's numbers. */
  const money = (v: number | null) =>
    v === null ? "—" : v >= 1000 ? `$${(v / 1000).toFixed(1)}k` : `$${v}`;
  const rate = (back: number) => {
    const seen = at("patients", back);
    const no = at("noshows", back);
    if (seen === null || no === null || seen + no === 0) return "—";
    return `${((no / (seen + no)) * 100).toFixed(1)}%`;
  };

  const PULSE = {
    patients: at("patients") ?? "—",
    revenue: money(at("gross")),
    noshow: rate(0),
    prev: {
      patients: at("patients", 1) ?? "—",
      revenue: money(at("gross", 1)),
      noshow: rate(1),
    },
  };

  return {
    KPI_WEEKS: weeks.map((iso) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${dayOfMonth(iso)}`),
    KPI_ENTRIES,
    KPI_NOTES,
    PULSE,
  };
}

export interface EngineData {
  PEOPLE: Record<string, unknown>;
  TASKS: unknown[];
  TODAY: number;
  TODAY_ISO: string;
  TIME_ZONE: string;
  WEEK: unknown[];
  ME: string;
  STATS: unknown;
  MONTH_LABEL: string;
  MONTH_NUM: number;
  KPI_WEEKS: string[];
  KPI_ENTRIES: Record<string, (number | null)[]>;
  KPI_NOTES: Record<string, string>;
  PULSE: unknown;
  CHECKLISTS: Record<string, unknown>;
  ROUTINES: unknown[];
  FOCUS: Record<string, number[]>;
  STICKIES: Record<string, unknown[]>;
  NOTEPADS: Record<string, string>;
  COMMENTS: Record<string, unknown[]>;
  DONE_TODAY: Record<string, unknown[]>;
  ESCALATION: Record<string, unknown>;
  ARCHIVE: Record<string, unknown[]>;
  CHAINS: Record<string, unknown>;
  ALERTS: Record<string, unknown[]>;
  /** Slug -> database id, so writes can address the real row. */
  userIds: Record<string, string>;
}

export async function loadEngineData(): Promise<EngineData | null> {
  const board = await loadBoard();
  const me = await getSignedInUser(board.users);
  if (!me) return null;
  return buildEngineData(board, new Date(), me);
}

/* Kept pure and separate from the fetch so it can be exercised against a
   snapshot of the real rows without a database connection. */
export function buildEngineData(
  board: Board,
  now: Date = new Date(),
  /* Who is signed in. Defaults to a Super Admin so the design-check route can
     render without a session. */
  me?: AppUser
): EngineData | null {
  const { users, tasks, cadence } = board;
  if (!users.length) return null;      // database unreachable or empty

  const slugs = new Map(users.map((u) => [u.id, slugOf(u)]));
  const kpi = buildKpi(board, now);

  const PEOPLE: Record<string, unknown> = {};
  const userIds: Record<string, string> = {};
  users.forEach((u) => {
    const slug = slugOf(u);
    userIds[slug] = u.id;
    PEOPLE[slug] = {
      name: u.name,
      color: u.avatar_color,
      role: u.role === "super_admin" ? "Super Admin" : "Standard",
      ...(LAYOUTS[slug] ?? { layout: "workspace" }),
    };
  });

  /* The engine coerces task ids with Number() in several places, so it gets
     sequential integers. `dbId` carries the real uuid for writes. */
  const real = tasks.filter((t) => !t.is_template);
  const idOf = new Map<string, number>();
  real.forEach((t, i) => idOf.set(t.id, i + 1));

  const TASKS = real.map((t) => {
    const start = dayInThisMonth(t.due_date, now);
    const owners = t.assignees.map((id) => slugs.get(id)).filter(Boolean) as string[];
    return {
      id: idOf.get(t.id)!,
      dbId: t.id,
      title: t.title,
      lane: t.lane,
      pri: t.priority,
      rank: t.order_index,
      /* When it landed on the list, which is a different question from when
         it is due — "what came in this week" has no other way to be asked. */
      added: (t.created_at ?? "").slice(0, 10) || null,
      /* And the same instant as the activity log shows it. The design had no
         real value here and derived a plausible-looking one from the due
         date, which is why the log claimed tasks were created days after they
         were. */
      created: t.created_at ? fmtInstant(t.created_at, now) : null,
      who: owners[0] ?? null,
      ...(owners.length > 1 ? { co: owners.slice(1) } : {}),
      status: STATUS_TO_ENGINE[t.status] ?? "todo",
      ...(t.due_date ? { due: fmtDue(t.due_date), dueISO: t.due_date } : {}),
      ...(start ? { s: start, e: start } : {}),
      ...(t.space ? { space: slugs.get(t.space) } : {}),
      ...(t.description ? { desc: t.description } : {}),
      /* The engine's own field names: `subs` for the sub-bullets and `bp`
         for brain power. Emitting anything else reads as absent, which is
         silent -- the planner simply behaves as though nothing is heavy. */
      ...(t.steps ? { subs: t.steps } : {}),
      ...(t.est_time_minutes ? { est: fmtEst(t.est_time_minutes) } : {}),
      ...(t.brain_power ? { bp: t.brain_power } : {}),
      ...(t.unsorted ? { unsorted: true } : {}),
      ...(t.requires_license ? { license: true } : {}),
      ...(t.blocked_by.length
        ? { blockedBy: real.find((x) => x.id === t.blocked_by[0])?.title ?? "another task" }
        : {}),
    };
  });

  /* Recurring templates become each person's checklists, grouped by the
     cadence recorded on the template. Completion is a tick dated today, not a
     flag on the template — otherwise yesterday's tick hides today's work. */
  const ticked = new Set(board.ticks);
  const CHECKLISTS: Record<string, unknown> = {};
  const CADENCES: [string, string][] = [
    ["Daily", "daily"], ["Weekly", "weekly"], ["Monthly", "monthly"],
  ];
  Object.keys(userIds).forEach((slug) => {
    const mine = tasks.filter(
      (t) => t.is_template && t.assignees.includes(userIds[slug])
    );
    CHECKLISTS[slug] = CADENCES.map(([title, freq]) => ({
      title,
      items: mine
        /* Anything without a rule is treated as weekly, which is where the
           design puts work whose cadence nobody has pinned down. */
        .filter((t) => (cadence[t.id] ?? "weekly") === freq)
        .map((t) => ({
          t: t.title, done: ticked.has(t.id), dbId: t.id,
          /* Weekly and monthly routines say which day they fall on. */
          ...(board.schedules[t.id] ? { when: board.schedules[t.id] } : {}),
        })),
    }));
  });

  /* The same templates again, as one flat list rather than sliced per person.
     A routine belongs to whoever does it — that is what makes it show up in
     their My Space checklist — but the business also needs to see all of them
     at once, which is a view the per-person shape cannot give. Both read the
     same rows, so ticking it in either place is the same tick. */
  const ROUTINES = tasks
    .filter((t) => t.is_template)
    .map((t) => {
      const rule = board.rules[t.id];
      const owners = t.assignees.map((id) => slugs.get(id)).filter(Boolean) as string[];
      return {
        id: t.id,
        t: t.title,
        lane: t.lane,
        /* Whose space it belongs to, or null for the practice's. A household
           routine is still a real routine -- it just isn't the team's
           business, and everyone seeing it was the complaint. */
        space: t.space ? slugs.get(t.space) ?? null : null,
        who: owners,
        freq: rule?.frequency ?? cadence[t.id] ?? "weekly",
        every: rule?.every_n ?? 1,
        dow: rule?.day_of_week ?? null,
        dom: rule?.day_of_month ?? null,
        when: board.schedules[t.id] ?? "",
        done: ticked.has(t.id),
      };
    })
    .sort((a, b) => a.t.localeCompare(b.t));

  const perPerson = <T,>(make: () => T) =>
    Object.fromEntries(Object.keys(userIds).map((s) => [s, make()]));

  /* ---- the collections that now have tables behind them ---- */
  const STICKIES = perPerson<unknown[]>(() => []);
  board.stickies.forEach((n, i) => {
    const who = slugs.get(n.user_id);
    if (who && STICKIES[who]) {
      STICKIES[who].push({ id: "s" + i, text: n.body, when: n.when_label ?? "", tone: n.tone });
    }
  });

  const NOTEPADS = perPerson<string>(() => "");
  board.notepads.forEach((n) => {
    const who = slugs.get(n.user_id);
    if (who) NOTEPADS[who] = n.body;
  });

  const FOCUS = perPerson<number[]>(() => []);
  board.focus.forEach((p) => {
    const who = slugs.get(p.user_id);
    const id = idOf.get(p.task_id);
    /* A pick whose task was deleted is simply gone, not an error. */
    if (who && id && FOCUS[who]) FOCUS[who].push(id);
  });

  /* The archive is every finished task plus the notes, stickies and routines
     that were filed by hand. Task entries are derived from the task itself
     rather than stored: a completed task is already the record, and a stored
     copy would go stale the moment it was reopened or renamed. That also
     means work finished before any of this existed still shows up. */
  const ARCHIVE: Record<string, { at: string; entry: Record<string, unknown> }[]> =
    Object.fromEntries(Object.keys(userIds).map((s) => [s, []]));

  board.archive.forEach((a) => {
    const who = slugs.get(a.user_id);
    if (!who || !ARCHIVE[who]) return;
    ARCHIVE[who].push({
      at: a.created_at,
      entry: {
        id: a.client_id ?? "a" + a.created_at, kind: a.kind, text: a.body,
        meta: a.meta, when: fmtWhen(a.created_at, now),
      },
    });
  });

  real.forEach((t) => {
    if (t.status !== "done" || !t.completed_at) return;
    t.assignees.forEach((uidv) => {
      const who = slugs.get(uidv);
      if (!who || !ARCHIVE[who]) return;
      ARCHIVE[who].push({
        at: t.completed_at!,
        entry: {
          id: "t" + t.id, kind: "task", text: t.title,
          meta: LANE_LABELS[t.lane] ?? t.lane,
          when: fmtWhen(t.completed_at!, now),
          taskId: idOf.get(t.id), derived: true,
        },
      });
    });
  });

  /* Newest first, so it reads as a diary. */
  const ARCHIVE_OUT: Record<string, unknown[]> = {};
  Object.entries(ARCHIVE).forEach(([who, rows]) => {
    ARCHIVE_OUT[who] = rows
      .sort((a, b) => b.at.localeCompare(a.at))
      .map((r) => r.entry);
  });

  /* Comments are keyed by the engine's integer task id. */
  const COMMENTS: Record<string, unknown[]> = {};
  board.comments.forEach((c) => {
    const id = idOf.get(c.task_id);
    if (!id) return;
    (COMMENTS[id] ||= []).push({
      ...(c.is_system ? { sys: true } : { who: slugs.get(c.user_id ?? "") }),
      text: c.body,
      /* `cid` is what stops a save from replacing the whole thread, and `at`
         is the instant it actually happened -- sent back untouched so the
         stored time is never re-derived from a formatted string. */
      cid: c.client_id,
      at: c.created_at,
      time: fmtInstant(c.created_at, now),
    });
  });

  /* Finished today, which is what the design's recap and streak read. */
  const DONE_TODAY = perPerson<unknown[]>(() => []);
  real.forEach((t) => {
    if (t.status !== "done" || !t.completed_at) return;
    if (new Date(t.completed_at).toDateString() !== now.toDateString()) return;
    t.assignees.forEach((uidv) => {
      const who = slugs.get(uidv);
      if (who && DONE_TODAY[who]) DONE_TODAY[who].push({ t: t.title, lane: t.lane });
    });
  });

  return {
    PEOPLE,
    TASKS,
    ME: me ? slugOf(me) : (users.find((u) => u.role === "super_admin") ?? users[0]).name.trim().toLowerCase().split(/\s+/)[0],
    TODAY: now.getDate(),
    TODAY_ISO: localISO(now),
    TIME_ZONE,
    WEEK: weekAround(now),
    STATS: computeStats(real, now),
    MONTH_LABEL: MONTHS[now.getMonth()],
    MONTH_NUM: now.getMonth() + 1,
    CHECKLISTS,
    ROUTINES,
    FOCUS,
    STICKIES,
    NOTEPADS,
    COMMENTS,
    DONE_TODAY,
    ESCALATION: {},
    ARCHIVE: ARCHIVE_OUT,
    CHAINS: {},
    ALERTS: perPerson<unknown[]>(() => []),
    ...kpi,
    userIds,
  };
}

