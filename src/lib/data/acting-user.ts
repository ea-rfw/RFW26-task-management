import { cookies } from "next/headers";
import type { AppUser } from "@/types/db";

const COOKIE = "rfw_acting_user";

/* Sign-in is off for the testing period, so "who am I" comes from a cookie set
   by the person switcher instead of from a session. When auth is turned back
   on this is the single place that changes: return the linked profile from
   getCurrentAppUser() and drop the switcher. */
export async function getActingUser(users: AppUser[]): Promise<AppUser | null> {
  if (!users.length) return null;          // database unreachable or empty
  const jar = await cookies();
  const id = jar.get(COOKIE)?.value;
  const picked = users.find((u) => u.id === id);
  if (picked) return picked;
  /* Default to a Super Admin so the first visit lands on a full view. */
  return users.find((u) => u.role === "super_admin") ?? users[0];
}

export const ACTING_COOKIE = COOKIE;
