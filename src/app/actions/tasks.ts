"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { ACTING_COOKIE } from "@/lib/data/acting-user";
import type { TaskLane, TaskPriority, TaskStatus } from "@/types/db";

/* Every page reads the same board, so a write refreshes all of them. */
function refresh() {
  ["/", "/team", "/my-space", "/archive", "/kpi"].forEach((p) => revalidatePath(p));
}

async function actingUserId() {
  const jar = await cookies();
  return jar.get(ACTING_COOKIE)?.value ?? null;
}

async function actingName(): Promise<string> {
  const id = await actingUserId();
  if (!id) return "Someone";
  const supabase = await createClient();
  const { data } = await supabase.from("users").select("name").eq("id", id).maybeSingle();
  return data?.name ?? "Someone";
}

/** Field changes write themselves into the task's own history. */
async function log(taskId: string, body: string) {
  const supabase = await createClient();
  await supabase.from("comments").insert({
    task_id: taskId,
    user_id: await actingUserId(),
    is_system: true,
    body,
  });
}

export async function setActingUser(userId: string) {
  const jar = await cookies();
  jar.set(ACTING_COOKIE, userId, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  refresh();
}

export async function toggleDone(taskId: string, done: boolean) {
  const supabase = await createClient();
  await supabase
    .from("tasks")
    .update({
      status: done ? "done" : "todo",
      completed_at: done ? new Date().toISOString() : null,
    })
    .eq("id", taskId);
  await log(taskId, `${await actingName()} marked this ${done ? "done" : "not done"}.`);
  refresh();
}

export async function updateField(
  taskId: string,
  field:
    | "status" | "priority" | "lane" | "due_date" | "title"
    | "description" | "steps" | "brain_power" | "est_time_minutes",
  value: string | number | null,
  label?: string
) {
  const supabase = await createClient();
  await supabase.from("tasks").update({ [field]: value === "" ? null : value }).eq("id", taskId);
  await log(taskId, `${await actingName()} changed ${label ?? field} to "${value ?? "none"}".`);
  refresh();
}

export async function reassign(taskId: string, userId: string | null) {
  const supabase = await createClient();
  await supabase.from("tasks").update({ assignee_id: userId }).eq("id", taskId);
  await supabase.from("task_assignees").delete().eq("task_id", taskId);
  if (userId) await supabase.from("task_assignees").insert({ task_id: taskId, user_id: userId });

  let who = "nobody";
  if (userId) {
    const { data } = await supabase.from("users").select("name").eq("id", userId).maybeSingle();
    who = data?.name ?? "someone";
  }
  await log(taskId, `${await actingName()} assigned this to ${who}.`);
  refresh();
}

export async function createTask(input: {
  title: string;
  description?: string;
  lane: TaskLane;
  priority: TaskPriority;
  status?: TaskStatus;
  assignee_id?: string | null;
  space?: string | null;
  due_date?: string | null;
  est_time_minutes?: number | null;
  brain_power?: number | null;
}) {
  const title = input.title.trim();
  if (!title) return;

  const supabase = await createClient();
  const me = await actingUserId();

  const { data, error } = await supabase
    .from("tasks")
    .insert({
      title,
      description: input.description?.trim() || null,
      lane: input.lane,
      priority: input.priority,
      status: input.status ?? "todo",
      assignee_id: input.assignee_id ?? null,
      owner_id: me,
      space: input.space ?? null,
      due_date: input.due_date || null,
      est_time_minutes: input.est_time_minutes ?? null,
      brain_power: input.brain_power ?? null,
      order_index: Date.now(),
    })
    .select("id")
    .single();

  if (error || !data) return;

  if (input.assignee_id) {
    await supabase.from("task_assignees").insert({ task_id: data.id, user_id: input.assignee_id });
  }
  await log(data.id, `${await actingName()} created this task.`);
  refresh();
}

export async function deleteTask(taskId: string) {
  const supabase = await createClient();
  await supabase.from("tasks").delete().eq("id", taskId);
  refresh();
}

export async function addComment(taskId: string, body: string) {
  if (!body.trim()) return;
  const supabase = await createClient();
  await supabase.from("comments").insert({
    task_id: taskId,
    user_id: await actingUserId(),
    body: body.trim(),
    is_system: false,
  });
  refresh();
}

export async function deleteComment(commentId: string) {
  const supabase = await createClient();
  await supabase.from("comments").delete().eq("id", commentId);
  refresh();
}

export async function updateComment(commentId: string, body: string) {
  if (!body.trim()) return;
  const supabase = await createClient();
  await supabase.from("comments").update({ body: body.trim() }).eq("id", commentId);
  refresh();
}
