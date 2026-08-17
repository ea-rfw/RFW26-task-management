"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar } from "@/components/ui";
import type { AppUser } from "@/types/db";

const LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/team", label: "Team" },
  { href: "/my-space", label: "My Space" },
  { href: "/archive", label: "Archive" },
  /* KPI is between Jean and Nataly: she needs the visibility, Jean enters the
     numbers, and nobody else has a reason to see the practice's finances. */
  { href: "/kpi", label: "KPI", superAdminOnly: true },
];

export function Nav({ me }: { me: AppUser }) {
  const pathname = usePathname();
  const links = LINKS.filter((l) => !l.superAdminOnly || me.role === "super_admin");

  return (
    <aside className="flex w-56 shrink-0 flex-col rounded-3xl bg-gradient-to-b from-[#cdb9f2] to-[#e6dbfa] p-5">
      <div className="mb-7 flex items-center gap-3">
        <Avatar user={me} size={38} />
        <div className="min-w-0">
          <div className="text-[11px] text-[#4a3a68]/70">Hi,</div>
          <div className="truncate text-[15px] font-bold text-[#4a3a68]">{me.name}</div>
          <div className="text-[10.5px] text-[#4a3a68]/70">
            {me.role === "super_admin" ? "Super Admin" : "Standard"}
          </div>
        </div>
      </div>

      <nav className="flex flex-col gap-1">
        {links.map((l) => {
          const active = pathname === l.href;
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-2xl px-4 py-2.5 text-[13.5px] font-semibold transition ${
                active ? "bg-white text-[#4a3a68] shadow-sm" : "text-[#4a3a68]/80 hover:bg-white/40"
              }`}
            >
              {l.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
