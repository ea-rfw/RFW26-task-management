"use client";

import { useTransition } from "react";
import { toggleDone, reassign, updateField, deleteTask } from "@/app/actions/tasks";
import { Avatar, LaneChip, PriorityChip, StatusChip } from "@/components/ui";
import type { AppUser, TaskStatus } from "@/types/db";
import type { TaskRow } from "@/lib/data/queries";

const STATUSES: TaskStatus[] = ["todo", "in_progress", "blocked", "stuck", "done"];

/* One row, fully editable in place. Every control writes straight to Supabase
   and the change is logged to the task's comment thread by the action. */
export function TaskLine({
  task, users, showWaiting = true,
}: { task: TaskRow; users: AppUser[]; showWaiting?: boolean }) {
  const [pending, start] = useTransition();
  const done = task.status === "done";
  const owners = task.assignees.map((id) => users.find((u) => u.id === id)).filter(Boolean) as AppUser[];
  const overdue = task.due_date && task.due_date < new Date().toISOString().slice(0, 10) && !done;

  return (
    <div className={`flex items-start gap-3 rounded-2xl px-3 py-2.5 transition ${pending ? "opacity-50" : ""} ${done ? "bg-[#f7f3fd]" : "bg-[#faf7fd] hover:bg-[#f2ecfb]"}`}>
      <button
        onClick={() => start(() => void toggleDone(task.id, !done))}
        aria-label={done ? "Mark not done" : "Mark done"}
        className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 text-[10px] text-white transition ${
          done ? "border-[#4f9d68] bg-[#4f9d68]" : "border-[#ddd3ef] hover:border-[#6faa80]"
        }`}
      >
        {done ? "✓" : ""}
      </button>

      <div className="min-w-0 flex-1">
        <div className={`text-[13.5px] font-semibold text-[#3f3355] ${done ? "line-through opacity-50" : ""}`}>
          {task.title}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <LaneChip lane={task.lane} />
          <PriorityChip priority={task.priority} long />
          <StatusChip status={task.status} />
          {task.due_date && (
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${overdue ? "bg-rose-100 text-rose-700" : "bg-[#f7f3fd] text-[#9c90b5]"}`}>
              {task.due_date}
            </span>
          )}
          {task.requires_license && (
            <span title="Requires an NP license" className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">NP</span>
          )}
          {showWaiting && task.blocks.length > 0 && (
            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
              {task.blocks.length} waiting on this
            </span>
          )}
        </div>
        {task.blocked_by.length > 0 && (
          <div className="mt-1.5 rounded-lg bg-orange-50 px-2 py-1 text-[10.5px] font-semibold text-orange-700">
            Waiting on another task
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <select
          value={task.status}
          onChange={(e) => start(() => void updateField(task.id, "status", e.target.value, "status"))}
          className="rounded-lg border border-[#ece5f7] bg-white px-1.5 py-1 text-[10.5px] text-[#6f6389]"
          aria-label="Status"
        >
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
        </select>
        <select
          value={task.assignee_id ?? ""}
          onChange={(e) => start(() => void reassign(task.id, e.target.value || null))}
          className="rounded-lg border border-[#ece5f7] bg-white px-1.5 py-1 text-[10.5px] text-[#6f6389]"
          aria-label="Assignee"
        >
          <option value="">Unassigned</option>
          {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        {owners[0] && <Avatar user={owners[0]} size={22} />}
        <button
          onClick={() => { if (confirm(`Delete "${task.title}"?`)) start(() => void deleteTask(task.id)); }}
          className="rounded-lg px-1.5 py-1 text-[11px] text-[#9c90b5] hover:bg-rose-50 hover:text-rose-600"
          aria-label="Delete task"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
