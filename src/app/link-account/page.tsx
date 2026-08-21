import "@/app/globals.css";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";

/* Reached only when someone is signed in but has no team profile. Linking now
   happens automatically in the auth callback by matching the verified Google
   email, so there is nothing to choose here — offering a list of profiles to
   claim would let any signed-in account take any unclaimed one. */
export default async function LinkAccountPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: linked } = await supabase
    .from("users")
    .select("id")
    .eq("auth_user_id", user.id)
    .maybeSingle();
  if (linked) redirect("/");

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f5f1fb] px-6">
      <main className="w-full max-w-md rounded-3xl bg-white p-8 shadow-sm ring-1 ring-black/5">
        <h1 className="text-xl font-bold text-[#3f3355]">This account isn&apos;t on the team</h1>
        <p className="mt-3 text-sm text-[#6f6389]">
          You signed in as <b className="text-[#3f3355]">{user.email}</b>, which
          doesn&apos;t match any RFW Task Space profile.
        </p>
        <p className="mt-3 text-sm text-[#6f6389]">
          Ask Jean or Nataly to add this address, then sign in again. If you have a
          second Google account, check you used the right one.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-block rounded-full bg-[#7c5fd3] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#6b4fc0]"
        >
          Try a different account
        </Link>
      </main>
    </div>
  );
}
