export type UserRole = "super_admin" | "standard";
export type AvatarColor = "green" | "purple" | "blue" | "yellow" | "orange";
export type TaskCategory = "business" | "personal" | "legal" | "household";
export type TaskStatus = "todo" | "in_progress" | "blocked" | "stuck" | "done";
export type TaskPriority = "low" | "medium" | "high" | "asap";
export type RecurringFrequency = "daily" | "weekly" | "monthly";

export interface AppUser {
  id: string;
  auth_user_id: string | null;
  name: string;
  email: string;
  role: UserRole;
  avatar_color: AvatarColor;
  avatar_url: string | null;
  created_at: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  category: TaskCategory;
  owner_id: string | null;
  assignee_id: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  est_time_minutes: number | null;
  brain_power: number | null;
  due_date: string | null;
  space: string | null;
  order_index: number;
  is_template: boolean;
  recurring_rule_id: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface TaskShare {
  task_id: string;
  user_id: string;
  created_at: string;
}

export interface TaskDependency {
  task_id: string;
  blocked_by_task_id: string;
  created_at: string;
}

export interface Comment {
  id: string;
  task_id: string;
  user_id: string | null;
  body: string;
  is_system: boolean;
  created_at: string;
}

export interface Attachment {
  id: string;
  task_id: string;
  uploaded_by: string | null;
  file_url: string;
  file_name: string;
  created_at: string;
}

export interface RecurringRule {
  id: string;
  task_template_id: string;
  frequency: RecurringFrequency;
  day_of_week: number | null;
  day_of_month: number | null;
  next_due_date: string;
  created_at: string;
}

export interface RecurringTaskLog {
  id: string;
  recurring_rule_id: string;
  task_id: string | null;
  due_date: string;
  completed_at: string | null;
  status: "pending" | "done" | "missed";
  created_at: string;
}

export interface TaskWithRelations extends Task {
  assignee: AppUser | null;
  owner: AppUser | null;
  shares: TaskShare[];
  dependency_ids: string[];
}
