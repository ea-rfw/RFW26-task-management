"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

/* Sign-in takes a first name rather than an address, because that is what the
   team asked for. The account underneath is still keyed to the real email, so
   nothing has to be migrated if Google sign-in is added later — the name is a
   convenience at the door, not a second identity. */
export async function signIn(
  _prev: { error?: string } | null,
  form: FormData
): Promise<{ error?: string }> {
  const name = String(form.get("username") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!name || !password) return { error: "Enter your name and password." };

  const supabase = await createClient();

  /* Resolve the name to its address server-side — doing it in the browser
     would publish the team's addresses to anyone who loaded the page.

     Through a function rather than a direct read: at this point there is no
     session, and the users table is readable only to an authenticated role.
     The function exposes just this one lookup. */
  const { data: email } = await supabase.rpc("email_for_name", { p_name: name });

  /* Same message whether the name or the password was wrong: saying which
     would confirm who has an account here. */
  const wrong = { error: "That name and password don't match." };
  if (!email) return wrong;

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return wrong;

  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
