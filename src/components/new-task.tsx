"use client";

import { useState, useTransition } from "react";
import { createTask } from "@/app/actions/tasks";
import { LANE_STYLES } from "@/lib/colors";
import type { AppUser, TaskLane, TaskPriority } from "@/types/db";

const LANES = Object.keys(LANE_STYLES) as TaskLane[];
const PRIORITIES: TaskPriority[] = ["p1", "p2", "p3", "p4"];

/* Only the title is required; everything else can be filled in later. Opened
   from My Space it defaults to that person's own space with no assigning. */
export function NewTask({
  users, defaultSpace = null, defaultLane = "admin", defaultAssignee = null, label = "New Task",
}: {
  users: AppUser[]; defaultSpace?: string | null; defaultLane?: TaskLane;
  defaultAssignee?: string | null; label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [title, setTitle] = useState("");
  const [lane, setLane] = useState<TaskLane>(defaultLane);
  const [priority, setPriority] = useState<TaskPriority>("p3");
  const [assignee, setAssignee] = useState<string>(defaultAssignee ?? "");
  const [due, setDue] = useState("");

  function submit() {
    if (!title.trim()) return;
    start(async () => {
      await createTask({
        title, lane, priority,
        assignee_id: assignee || null,
        space: defaultSpace,
        due_date: due || null,
      });
      setTitle(""); setDue(""); setOpen(false);
    });
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="rounded-full bg-[#7c5fd3] px-4 py-2 text-[12.5px] font-semibold text-white transition hover:bg-[#6b4fc0]"
      >
        + {label}
      </button>
    );
  }

  return (
    <div className="w-full rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") submit(); if (e.key === "Escape") setOpen(false); }}
        placeholder="What needs doing?"
        className="w-full rounded-xl border border-[#ece5f7] px-3 py-2 text-[13.5px] outline-none focus:border-[#7c5fd3]"
      />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <select value={lane} onChange={(e) => setLane(e.target.value as TaskLane)}
          className="rounded-lg border border-[#ece5f7] px-2 py-1.5 text-[11.5px]">
          {LANES.map((l) => <option key={l} value={l}>{LANE_STYLES[l].label}</option>)}
        </select>
        <select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}
          className="rounded-lg border border-[#ece5f7] px-2 py-1.5 text-[11.5px]">
          {PRIORITIES.map((p) => <option key={p} value={p}>{p.toUpperCase()}</option>)}
        </select>
        {!defaultSpace && (
          <select value={assignee} onChange={(e) => setAssignee(e.target.value)}
            className="rounded-lg border border-[#ece5f7] px-2 py-1.5 text-[11.5px]">
            <option value="">Unassigned — send to triage</option>
            {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        )}
        <input type="date" value={due} onChange={(e) => setDue(e.target.value)}
          className="rounded-lg border border-[#ece5f7] px-2 py-1.5 text-[11.5px]" />
        <div className="flex-1" />
        <button onClick={() => setOpen(false)} className="px-3 py-1.5 text-[12px] text-[#9c90b5]">Cancel</button>
        <button onClick={submit} disabled={pending || !title.trim()}
          className="rounded-full bg-[#7c5fd3] px-4 py-1.5 text-[12px] font-semibold text-white disabled:opacity-40">
          Create
        </button>
      </div>
      {defaultSpace && (
        <p className="mt-2 text-[10.5px] text-[#9c90b5]">
          Saved to your own space — only you and the Super Admins can see it.
        </p>
      )}
    </div>
  );
}
