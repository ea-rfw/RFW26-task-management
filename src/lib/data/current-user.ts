import { createClient } from "@/lib/supabase/server";
import type { AppUser } from "@/types/db";
import { redirect } from "next/navigation";

/** Loads the authenticated Supabase user's linked app profile, or null if unlinked. */
export async function getCurrentAppUser(): Promise<AppUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data } = await supabase
    .from("users")
    .select("*")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  /* Revoking access bans the account and drops its sessions, so this should
     never be reached. It is here because a cookie that outlives the ban would
     otherwise keep working, and "should never happen" is a poor guard on the
     door someone has just been shown out of. */
  if (data && (data as AppUser).has_access === false) return null;

  return (data as AppUser) ?? null;
}

/** Same as getCurrentAppUser but redirects to /link-account when unlinked. */
export async function requireAppUser(): Promise<AppUser> {
  const appUser = await getCurrentAppUser();
  if (!appUser) redirect("/link-account");
  return appUser;
}
