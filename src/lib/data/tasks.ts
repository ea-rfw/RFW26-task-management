import { createClient } from "@/lib/supabase/server";
import type { Task } from "@/types/db";

const TASK_SELECT = "*";

/** Team-visible board: all tasks with space = null. */
export async function fetchTeamTasks(): Promise<Task[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select(TASK_SELECT)
    .is("space", null)
    .order("order_index", { ascending: true });
  if (error) throw error;
  return data as Task[];
}

/** Everything visible in a given user's individual space (RLS narrows the rest). */
export async function fetchSpaceTasks(spaceUserId: string): Promise<Task[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select(TASK_SELECT)
    .eq("space", spaceUserId)
    .order("order_index", { ascending: true });
  if (error) throw error;
  return data as Task[];
}

/** All tasks assigned to a user, any space, for Dashboard "Today"/"This week". */
export async function fetchAssignedTasks(userId: string): Promise<Task[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select(TASK_SELECT)
    .eq("assignee_id", userId)
    .neq("status", "done")
    .order("due_date", { ascending: true, nullsFirst: false });
  if (error) throw error;
  return data as Task[];
}

export async function fetchTaskById(id: string): Promise<Task | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("tasks").select(TASK_SELECT).eq("id", id).maybeSingle();
  if (error) throw error;
  return data as Task | null;
}

export async function fetchComments(taskId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("comments")
    .select("*")
    .eq("task_id", taskId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data;
}

export async function fetchDependencies(taskId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("task_dependencies")
    .select("*")
    .eq("task_id", taskId);
  if (error) throw error;
  return data;
}

export async function fetchCompletionStreak(userId: string): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select("completed_at")
    .eq("assignee_id", userId)
    .not("completed_at", "is", null)
    .order("completed_at", { ascending: false })
    .limit(60);
  if (error) throw error;

  const days = new Set(
    (data as { completed_at: string }[]).map((t) => t.completed_at.slice(0, 10))
  );

  let streak = 0;
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);

  for (;;) {
    const key = cursor.toISOString().slice(0, 10);
    if (days.has(key)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else if (streak === 0 && key === new Date().toISOString().slice(0, 10)) {
      cursor.setDate(cursor.getDate() - 1);
      continue;
    } else {
      break;
    }
  }
  return streak;
}
