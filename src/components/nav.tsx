"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { useAppData } from "@/components/app-providers";
import { createClient } from "@/lib/supabase/client";

const LINKS = [
  { href: "/", label: "Dashboard", icon: "🏠" },
  { href: "/team", label: "Team View", icon: "🧺" },
  { href: "/my-space", label: "My Space", icon: "🌸" },
];

export function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser } = useAppData();
  const supabase = createClient();

  async function signOut() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="flex h-full w-60 shrink-0 flex-col rounded-3xl bg-gradient-to-b from-purple-200/70 to-purple-100/70 p-5">
      <div className="mb-8 flex items-center gap-3 px-1">
        <Avatar user={currentUser} size="lg" />
        <div>
          <p className="text-xs text-purple-500">Hi,</p>
          <p className="font-semibold text-purple-900">{currentUser.name} 👋</p>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {LINKS.map((link) => {
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition ${
                active
                  ? "bg-white text-purple-700 shadow-sm"
                  : "text-purple-700/70 hover:bg-white/60"
              }`}
            >
              <span>{link.icon}</span>
              {link.label}
            </Link>
          );
        })}
      </nav>

      <button
        onClick={signOut}
        className="mt-4 rounded-2xl px-4 py-2 text-left text-sm text-purple-500/80 hover:bg-white/50"
      >
        ⏻ Sign out
      </button>
    </aside>
  );
}
