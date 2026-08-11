"use client";

import { Avatar } from "@/components/avatar";
import { LANE_STYLES, PRIORITY_STYLES } from "@/lib/colors";
import { useAppData } from "@/components/app-providers";
import type { Task } from "@/types/db";
import { format, isPast, isToday } from "date-fns";

export function TaskCard({
  task,
  onOpen,
  dragHandleProps,
}: {
  task: Task;
  onOpen: () => void;
  dragHandleProps?: Record<string, unknown>;
}) {
  const { users } = useAppData();
  const assignee = users.find((u) => u.id === task.assignee_id) ?? null;
  const lane = LANE_STYLES[task.lane];
  const overdue = task.due_date && isPast(new Date(task.due_date)) && !isToday(new Date(task.due_date)) && task.status !== "done";

  return (
    <button
      onClick={onOpen}
      {...dragHandleProps}
      className="flex w-full flex-col gap-2 rounded-2xl bg-white p-3 text-left shadow-sm ring-1 ring-black/5 transition hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-gray-800 line-clamp-2">{task.title}</p>
        <Avatar user={assignee} size="sm" />
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${lane.chip}`}>
          {lane.label}
        </span>
        {task.requires_license && (
          <span
            title="Requires an NP license"
            className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-700"
          >
            NP
          </span>
        )}
        {task.status === "blocked" && (
          <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-medium text-red-700">
            Blocked
          </span>
        )}
        {task.due_date && (
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
              overdue ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-500"
            }`}
          >
            {format(new Date(task.due_date), "MMM d")}
          </span>
        )}
        {task.brain_power && (
          <span className="rounded-full bg-fuchsia-100 px-2 py-0.5 text-[10px] font-medium text-fuchsia-700">
            🧠 {task.brain_power}
          </span>
        )}
      </div>
    </button>
  );
}

export function priorityDot(priority: Task["priority"]) {
  return PRIORITY_STYLES[priority].dot;
}
