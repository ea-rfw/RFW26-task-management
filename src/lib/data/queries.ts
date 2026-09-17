import { createClient } from "@/lib/supabase/server";
import { zonedISO } from "@/lib/time";
import type { AppUser, Task, TaskLane } from "@/types/db";

export interface TaskRow extends Task {
  assignees: string[];        // user ids, primary first
  blocked_by: string[];       // task ids this one waits on
  blocks: string[];           // task ids waiting on this one
}

export interface RuleShape {
  frequency: string;
  every_n: number;
  day_of_week: number | null;
  day_of_month: number | null;
}

export interface Board {
  users: AppUser[];
  tasks: TaskRow[];
  /** Template task id -> "daily" | "weekly" | "monthly". */
  cadence: Record<string, string>;
  /** Template task id -> "Every other Friday", "Monthly on the 28th". */
  schedules: Record<string, string>;
  /** Template task id -> the rule itself, for screens that let you edit it. */
  rules: Record<string, RuleShape>;
  stickies: { user_id: string; body: string; tone: string; when_label: string | null }[];
  notepads: { user_id: string; body: string }[];
  focus: { user_id: string; task_id: string }[];
  archive: { user_id: string; client_id: string | null; kind: string; body: string; meta: string | null; created_at: string }[];
  /** Template ids ticked today. */
  ticks: string[];
  kpiEntries: { kpi_key: string; week_start: string; value: number | null }[];
  kpiNotes: { kpi_key: string; note: string }[];
  comments: { task_id: string; client_id: string; user_id: string | null; body: string; is_system: boolean; created_at: string }[];
}

/* One round trip for the whole board. Every page needs the same shape, and the
   dataset is small enough (about 110 rows) that paging it would add complexity
   without buying anything. */
export async function loadBoard(): Promise<Board> {
  const supabase = await createClient();

  const [{ data: users }, { data: tasks }, { data: links }, { data: deps }, { data: rules }] =
    await Promise.all([
      supabase.from("users").select("*").order("name"),
      supabase.from("tasks").select("*").order("order_index"),
      supabase.from("task_assignees").select("task_id, user_id"),
      supabase.from("task_dependencies").select("task_id, blocked_by_task_id"),
      /* The rule points at its template, not the other way round. */
      supabase
        .from("recurring_rules")
        .select("task_template_id, frequency, day_of_week, day_of_month, every_n"),
    ]);

  /* Which routines count as ticked "today" is the practice's day. */
  const today = zonedISO();
  const [
    { data: stickies }, { data: notepads }, { data: focus }, { data: archive },
    { data: ticks }, { data: kpiEntries }, { data: kpiNotes }, { data: comments },
  ] = await Promise.all([
    supabase.from("stickies").select("user_id, body, tone, when_label").order("position"),
    supabase.from("notepads").select("user_id, body"),
    supabase.from("focus_picks").select("user_id, task_id").order("position"),
    supabase.from("archive_entries").select("user_id, client_id, kind, body, meta, created_at")
      .order("created_at", { ascending: false }),
    /* Only today's ticks: a daily routine ticked yesterday is due again. */
    supabase.from("checklist_ticks").select("template_id").eq("on_date", today),
    supabase.from("kpi_entries").select("kpi_key, week_start, value").order("week_start"),
    supabase.from("kpi_notes").select("kpi_key, note"),
    supabase.from("comments").select("task_id, client_id, user_id, body, is_system, created_at")
      .order("created_at"),
  ]);

  const cadence: Record<string, string> = {};
  const schedules: Record<string, string> = {};
  const ruleOf: Record<string, RuleShape> = {};
  (rules ?? []).forEach((r) => {
    cadence[r.task_template_id] = r.frequency;
    const label = describeRule(r);
    if (label) schedules[r.task_template_id] = label;
    ruleOf[r.task_template_id] = {
      frequency: r.frequency,
      every_n: r.every_n ?? 1,
      day_of_week: r.day_of_week,
      day_of_month: r.day_of_month,
    };
  });

  const byTask = new Map<string, string[]>();
  (links ?? []).forEach((l) => {
    const list = byTask.get(l.task_id) ?? [];
    list.push(l.user_id);
    byTask.set(l.task_id, list);
  });

  const blockedBy = new Map<string, string[]>();
  const blocks = new Map<string, string[]>();
  (deps ?? []).forEach((d) => {
    blockedBy.set(d.task_id, [...(blockedBy.get(d.task_id) ?? []), d.blocked_by_task_id]);
    blocks.set(d.blocked_by_task_id, [...(blocks.get(d.blocked_by_task_id) ?? []), d.task_id]);
  });

  const rows: TaskRow[] = ((tasks ?? []) as Task[]).map((t) => {
    /* The primary assignee leads the list — it decides the single row a task
       occupies in the distribution chart. */
    const ids = byTask.get(t.id) ?? [];
    const ordered = t.assignee_id
      ? [t.assignee_id, ...ids.filter((i) => i !== t.assignee_id)]
      : ids;
    return {
      ...t,
      assignees: ordered,
      blocked_by: blockedBy.get(t.id) ?? [],
      blocks: blocks.get(t.id) ?? [],
    };
  });

  return {
    users: (users ?? []) as AppUser[],
    tasks: rows,
    cadence,
    schedules,
    rules: ruleOf,
    stickies: stickies ?? [],
    notepads: notepads ?? [],
    focus: focus ?? [],
    archive: archive ?? [],
    ticks: (ticks ?? []).map((t) => t.template_id),
    kpiEntries: kpiEntries ?? [],
    kpiNotes: kpiNotes ?? [],
    comments: comments ?? [],
  };
}

export async function loadComments(taskId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("comments")
    .select("*")
    .eq("task_id", taskId)
    .order("created_at");
  return data ?? [];
}

/* ---------- shared helpers ---------- */

const DOW = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function ordinal(n: number): string {
  const rest = n % 100;
  if (rest >= 11 && rest <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
}

/* Says a rule the way someone would say it out loud. "Weekly" on its own does
   not tell anyone which day to do the thing, which is the whole complaint. */
export function describeRule(r: {
  frequency: string;
  day_of_week: number | null;
  day_of_month: number | null;
  every_n?: number | null;
}): string {
  const every = r.every_n ?? 1;
  if (r.frequency === "daily") return every > 1 ? `Every ${every} days` : "";
  if (r.frequency === "weekly") {
    if (r.day_of_week === null || r.day_of_week === undefined) {
      return every > 1 ? `Every ${every} weeks` : "";
    }
    const day = DOW[r.day_of_week];
    return every === 1 ? `Every ${day}`
         : every === 2 ? `Every other ${day}`
         : `Every ${every} weeks on ${day}`;
  }
  if (r.frequency === "monthly") {
    if (r.day_of_month === null || r.day_of_month === undefined) {
      return every > 1 ? `Every ${every} months` : "";
    }
    const day = ordinal(r.day_of_month);
    return every === 1 ? `On the ${day}` : `Every ${every} months, the ${day}`;
  }
  return "";
}

export const isTeamLane = (lane: TaskLane) => lane !== "personal" && lane !== "household";

/** Tasks on the team board: no personal space, and a business lane. */
export const teamTasks = (tasks: TaskRow[]) =>
  tasks.filter((t) => !t.space && isTeamLane(t.lane) && !t.is_template);

/** Everything a person owns, templates excluded. */
export const tasksFor = (tasks: TaskRow[], userId: string) =>
  tasks.filter((t) => t.assignees.includes(userId) && !t.is_template);

/** Recurring templates belonging to a person, grouped by cadence. */
export const routinesFor = (tasks: TaskRow[], userId: string) =>
  tasks.filter((t) => t.is_template && t.assignees.includes(userId));

/** Due today or overdue. Undated work stays on the boards, not in Today. */
export function dueByToday(tasks: TaskRow[]) {
  const today = zonedISO();
  return tasks.filter((t) => t.due_date && t.due_date <= today && t.status !== "done");
}

export const fmtMinutes = (m: number | null) =>
  !m ? null : m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}` : `${m}m`;
