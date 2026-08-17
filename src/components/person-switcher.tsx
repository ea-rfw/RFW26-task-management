"use client";

import { useTransition } from "react";
import { setActingUser } from "@/app/actions/tasks";
import { Avatar } from "@/components/ui";
import type { AppUser } from "@/types/db";

/* Stands in for signing in while auth is off, so each person's view can be
   tested without five Google accounts. It disappears when sign-in returns. */
export function PersonSwitcher({ users, meId }: { users: AppUser[]; meId: string }) {
  const [pending, start] = useTransition();

  return (
    <div className="flex items-center gap-2 rounded-full bg-[#f7f3fd] px-3 py-1.5">
      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#9c90b5]">
        Viewing as
      </span>
      {users.map((u) => (
        <button
          key={u.id}
          disabled={pending}
          onClick={() => start(() => void setActingUser(u.id))}
          className={`rounded-full transition ${
            u.id === meId ? "ring-2 ring-[#7c5fd3] ring-offset-1" : "opacity-60 hover:opacity-100"
          }`}
          title={u.name}
        >
          <Avatar user={u} size={26} />
        </button>
      ))}
    </div>
  );
}
