import { createClient } from "@/lib/supabase/server";
import type { AppUser } from "@/types/db";

/* Who is signed in comes from the Supabase session, never from anything the
   browser can set. Row Level Security then decides what the query returns, so
   a standard user is only ever sent their own space and the team board.

   "View as" needs no server round trip: a Super Admin's query already returns
   everyone's rows, so the switcher just re-renders what the page was given.
   Nothing is granted by switching, because nothing extra is ever sent. */
export async function getSignedInUser(users: AppUser[]): Promise<AppUser | null> {
  if (!users.length) return null;          // database unreachable or empty

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  /* Signed in with Google but not one of the five: the callback signs those
     out, so reaching here means the link was removed after sign-in. */
  return users.find((u) => u.auth_user_id === user.id) ?? null;
}
