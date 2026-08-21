import { createClient } from "@/lib/supabase/server";
import type { AppUser, Task, TaskLane } from "@/types/db";

export interface TaskRow extends Task {
  assignees: string[];        // user ids, primary first
  blocked_by: string[];       // task ids this one waits on
  blocks: string[];           // task ids waiting on this one
}

export interface Board {
  users: AppUser[];
  tasks: TaskRow[];
  /** Template task id -> "daily" | "weekly" | "monthly". */
  cadence: Record<string, string>;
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
      supabase.from("recurring_rules").select("task_template_id, frequency"),
    ]);

  const cadence: Record<string, string> = {};
  (rules ?? []).forEach((r) => { cadence[r.task_template_id] = r.frequency; });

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

  return { users: (users ?? []) as AppUser[], tasks: rows, cadence };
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
  const today = new Date().toISOString().slice(0, 10);
  return tasks.filter((t) => t.due_date && t.due_date <= today && t.status !== "done");
}

export const fmtMinutes = (m: number | null) =>
  !m ? null : m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}` : `${m}m`;
