import { loadBoard, type Board } from "@/lib/data/queries";
import type { AppUser } from "@/types/db";

/* Shapes Supabase rows into the exact structures the v3 engine reads.
   The engine is carried over verbatim from the approved design, so this
   adapter bends to it rather than the other way round. */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
                "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The engine renders dates as "Aug 30". */
function fmtDue(iso: string | null): string | undefined {
  if (!iso) return undefined;
  const [, m, d] = iso.split("-").map(Number);
  if (!m || !d) return undefined;
  return `${MONTHS[m - 1]} ${d}`;
}

/** Day-of-month, but only for the current month — the week strip and the
    distribution chart both work within one month, as in the design. */
function dayInThisMonth(iso: string | null, now: Date): number | undefined {
  if (!iso) return undefined;
  const [y, m, d] = iso.split("-").map(Number);
  return y === now.getFullYear() && m === now.getMonth() + 1 ? d : undefined;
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
  const monday = new Date(now);
  /* getDay() is 0 for Sunday, which belongs to the week that just ended. */
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  return NAMES.map(([name, full], i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const isToday = d.toDateString() === now.toDateString();
    return { name, full, num: d.getDate(), ...(isToday ? { today: true } : {}) };
  });
}

/** Midnight on the Monday of the week containing `d`. */
function weekStart(d: Date) {
  const s = new Date(d);
  s.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  s.setHours(0, 0, 0, 0);
  return s;
}

/* Completions this week against last week, and the run of consecutive days
   with at least one completion. The design shipped these as fixed numbers in
   the markup, which would have shown the team invented figures. */
function computeStats(tasks: { status: string; completed_at: string | null }[], now: Date) {
  const thisWeek = weekStart(now);
  const lastWeek = new Date(thisWeek);
  lastWeek.setDate(thisWeek.getDate() - 7);

  const done = tasks
    .filter((t) => t.status === "done" && t.completed_at)
    .map((t) => new Date(t.completed_at!));

  const inRange = (from: Date, to: Date) =>
    done.filter((d) => d >= from && d < to).length;

  const doneWeek = inRange(thisWeek, new Date(thisWeek.getTime() + 7 * 864e5));
  const prior = inRange(lastWeek, thisWeek);

  /* The task import stamped every already-finished task with the same
     completed_at, so the prior week looks like a burst of work that never
     happened. Several completions sharing one instant is backfill, not
     history, and comparing against it would invent a trend. */
  const priorInstants = new Set(
    done.filter((d) => d >= lastWeek && d < thisWeek).map((d) => d.getTime())
  );
  const priorIsBackfill = prior > 1 && priorInstants.size === 1;
  const hasHistory = done.some((d) => d < thisWeek) && !priorIsBackfill;

  const days = new Set(done.map((d) => d.toDateString()));
  let streak = 0;
  const cursor = new Date(now);
  cursor.setHours(0, 0, 0, 0);
  /* Today not being done yet shouldn't read as a broken streak. */
  if (!days.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1);
  while (days.has(cursor.toDateString())) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  return { doneWeek, doneDelta: hasHistory ? doneWeek - prior : null, overdue: 0, streak };
}

export interface EngineData {
  PEOPLE: Record<string, unknown>;
  TASKS: unknown[];
  TODAY: number;
  WEEK: unknown[];
  STATS: unknown;
  MONTH_LABEL: string;
  MONTH_NUM: number;
  CHECKLISTS: Record<string, unknown>;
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
  return buildEngineData(await loadBoard());
}

/* Kept pure and separate from the fetch so it can be exercised against a
   snapshot of the real rows without a database connection. */
export function buildEngineData(
  { users, tasks, cadence }: Board,
  now: Date = new Date()
): EngineData | null {
  if (!users.length) return null;      // database unreachable or empty

  const slugs = new Map(users.map((u) => [u.id, slugOf(u)]));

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
      who: owners[0] ?? null,
      ...(owners.length > 1 ? { co: owners.slice(1) } : {}),
      status: STATUS_TO_ENGINE[t.status] ?? "todo",
      ...(t.due_date ? { due: fmtDue(t.due_date) } : {}),
      ...(start ? { s: start, e: start } : {}),
      ...(t.space ? { space: slugs.get(t.space) } : {}),
      ...(t.description ? { desc: t.description } : {}),
      ...(t.steps ? { steps: t.steps.split("\n").filter(Boolean) } : {}),
      ...(t.est_time_minutes ? { est: fmtEst(t.est_time_minutes) } : {}),
      ...(t.brain_power ? { brain: t.brain_power } : {}),
      ...(t.requires_license ? { license: true } : {}),
      ...(t.blocked_by.length
        ? { blockedBy: real.find((x) => x.id === t.blocked_by[0])?.title ?? "another task" }
        : {}),
    };
  });

  /* Recurring templates become each person's checklists, grouped by the
     cadence recorded on the template. */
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
        .map((t) => ({ t: t.title, done: t.status === "done", dbId: t.id })),
    }));
  });

  /* These have no tables yet, so they start empty rather than showing the
     mockup's sample content as though it were real. */
  const perPerson = <T,>(make: () => T) =>
    Object.fromEntries(Object.keys(userIds).map((s) => [s, make()]));

  return {
    PEOPLE,
    TASKS,
    TODAY: now.getDate(),
    WEEK: weekAround(now),
    STATS: computeStats(real, now),
    MONTH_LABEL: MONTHS[now.getMonth()],
    MONTH_NUM: now.getMonth() + 1,
    CHECKLISTS,
    FOCUS: perPerson<number[]>(() => []),
    STICKIES: perPerson<unknown[]>(() => []),
    NOTEPADS: perPerson<string>(() => ""),
    COMMENTS: {},
    DONE_TODAY: perPerson<unknown[]>(() => []),
    ESCALATION: {},
    ARCHIVE: perPerson<unknown[]>(() => []),
    CHAINS: {},
    ALERTS: perPerson<unknown[]>(() => []),
    userIds,
  };
}

