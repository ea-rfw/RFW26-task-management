import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";

  if (!code) return NextResponse.redirect(`${origin}/login?error=auth_failed`);

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(`${origin}/login?error=auth_failed`);

  /* Link the Google account to its team profile by matching the verified
     email from the provider. Doing it here rather than letting the person
     choose from a list matters: the list let anyone who could sign in claim
     any unclaimed profile, including a Super Admin one. */
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user?.email) {
    const email = user.email.toLowerCase();

    const { data: profile } = await supabase
      .from("users")
      .select("id, auth_user_id")
      .ilike("email", email)
      .maybeSingle();

    if (!profile) {
      /* Signed in with Google, but not one of the five. */
      await supabase.auth.signOut();
      return NextResponse.redirect(`${origin}/login?error=not_a_member`);
    }

    if (!profile.auth_user_id) {
      await supabase
        .from("users")
        .update({ auth_user_id: user.id })
        .eq("id", profile.id)
        .is("auth_user_id", null);
    } else if (profile.auth_user_id !== user.id) {
      /* The profile is already bound to a different Google account. */
      await supabase.auth.signOut();
      return NextResponse.redirect(`${origin}/login?error=already_linked`);
    }
  }

  return NextResponse.redirect(`${origin}${next}`);
}
