export type UserRole = "super_admin" | "standard";
export type AvatarColor = "green" | "purple" | "blue" | "yellow" | "orange";
/* Business lanes appear on the team board; personal and household never do. */
export type TeamLane =
  | "admin" | "legal" | "compliance" | "financial"
  | "practice" | "supplements" | "marketing" | "technical" | "non_profit";
export type PersonalLane = "personal" | "household";
export type TaskLane = TeamLane | PersonalLane;

export const TEAM_LANES: TeamLane[] = [
  "admin", "legal", "compliance", "financial",
  "practice", "supplements", "marketing", "technical", "non_profit",
];

export type TaskStatus = "todo" | "in_progress" | "blocked" | "stuck" | "done";

/* One scale carrying both vocabularies: P1 Urgent through P4 Low.
   `order_index` ranks tasks *within* a level, which is what lets one P1
   sit above another P1. */
export type TaskPriority = "p1" | "p2" | "p3" | "p4";
export type RecurringFrequency = "daily" | "weekly" | "monthly";

export interface AppUser {
  id: string;
  auth_user_id: string | null;
  name: string;
  email: string;
  role: UserRole;
  avatar_color: AvatarColor;
  avatar_url: string | null;
  /* False once someone has left. They keep their profile and every task still
     tagged to them; what they lose is the ability to sign in. */
  has_access: boolean;
  created_at: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  lane: TaskLane;
  owner_id: string | null;
  assignee_id: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  est_time_minutes: number | null;
  brain_power: number | null;
  due_date: string | null;
  space: string | null;
  /* Manual rank within a priority level. */
  order_index: number;
  /* "Requires NP License?" from the business tasks sheet. */
  requires_license: boolean;
  /* Informal breakdown, one step per line. Steps carry no status of their own. */
  steps: string | null;
  /* Who to chase when this has stalled; shown only on blocked/stuck items. */
  escalation_contact: string | null;
  /* Jotted down without a lane or priority decision, so the dashboard
     keeps nudging until someone categorises it. */
  unsorted: boolean;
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

/* A task can have several owners. `Task.assignee_id` remains the primary one —
   it decides the single row a task occupies in the team distribution chart —
   and this table holds the full set, including that primary owner. */
export interface TaskAssignee {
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
