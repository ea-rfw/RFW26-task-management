"use server";

import { createClient } from "@/lib/supabase/server";
import { requireAppUser } from "@/lib/data/current-user";
import { revalidatePath } from "next/cache";
import type { TaskCategory, TaskPriority, TaskStatus } from "@/types/db";

export interface CreateTaskInput {
  title: string;
  description?: string;
  category: TaskCategory;
  assignee_id?: string | null;
  priority: TaskPriority;
  est_time_minutes?: number | null;
  brain_power?: number | null;
  due_date?: string | null;
  space?: string | null;
}

export async function createTask(input: CreateTaskInput) {
  const me = await requireAppUser();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("tasks")
    .insert({
      title: input.title,
      description: input.description || null,
      category: input.category,
      assignee_id: input.assignee_id || null,
      owner_id: me.id,
      priority: input.priority,
      est_time_minutes: input.est_time_minutes ?? null,
      brain_power: input.brain_power ?? null,
      due_date: input.due_date || null,
      space: input.space ?? null,
      order_index: Date.now(),
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/");
  revalidatePath("/team");
  revalidatePath("/my-space");
  return data;
}

const FIELD_LABELS: Record<string, string> = {
  assignee_id: "assignee",
  status: "status",
  priority: "priority",
  category: "category",
  due_date: "due date",
  title: "title",
};

export async function updateTaskField(
  taskId: string,
  field: "assignee_id" | "status" | "priority" | "category" | "due_date" | "title",
  value: string | null,
  displayValue?: string
) {
  const me = await requireAppUser();
  const supabase = await createClient();

  const { error } = await supabase.from("tasks").update({ [field]: value }).eq("id", taskId);
  if (error) throw new Error(error.message);

  if (field === "status" && value === "done") {
    await supabase.from("tasks").update({ completed_at: new Date().toISOString() }).eq("id", taskId);
  }

  const label = FIELD_LABELS[field] ?? field;
  await supabase.from("comments").insert({
    task_id: taskId,
    user_id: me.id,
    is_system: true,
    body: `${me.name} changed ${label} to "${displayValue ?? value ?? "none"}".`,
  });

  revalidatePath("/");
  revalidatePath("/team");
  revalidatePath("/my-space");
}

export async function updateOrderIndex(taskId: string, orderIndex: number) {
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").update({ order_index: orderIndex }).eq("id", taskId);
  if (error) throw new Error(error.message);
  revalidatePath("/team");
}

export async function completeTask(taskId: string) {
  const me = await requireAppUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("tasks")
    .update({ status: "done" as TaskStatus, completed_at: new Date().toISOString() })
    .eq("id", taskId);
  if (error) throw new Error(error.message);
  await supabase.from("comments").insert({
    task_id: taskId,
    user_id: me.id,
    is_system: true,
    body: `${me.name} marked this task done. 🎉`,
  });
  revalidatePath("/");
  revalidatePath("/team");
  revalidatePath("/my-space");
}

export async function deleteTask(taskId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").delete().eq("id", taskId);
  if (error) throw new Error(error.message);
  revalidatePath("/");
  revalidatePath("/team");
  revalidatePath("/my-space");
}

export async function addComment(taskId: string, body: string) {
  const me = await requireAppUser();
  if (!body.trim()) return;
  const supabase = await createClient();
  const { error } = await supabase.from("comments").insert({
    task_id: taskId,
    user_id: me.id,
    body: body.trim(),
    is_system: false,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/team");
  revalidatePath("/my-space");
}

export async function shareTaskWith(taskId: string, userId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("task_shares").insert({ task_id: taskId, user_id: userId });
  if (error && error.code !== "23505") throw new Error(error.message);
  revalidatePath("/my-space");
  revalidatePath("/team");
}

export async function addDependency(taskId: string, blockedByTaskId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("task_dependencies")
    .insert({ task_id: taskId, blocked_by_task_id: blockedByTaskId });
  if (error && error.code !== "23505") throw new Error(error.message);
  revalidatePath("/team");
}
