"use client";

import "@/app/globals.css";
import { createClient } from "@/lib/supabase/client";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

/* The callback redirects here with a reason when sign-in can't complete.
   Without this the page just silently reappeared, which reads as a bug. */
const ERRORS: Record<string, string> = {
  auth_failed: "That sign-in didn't complete. Please try again.",
  not_a_member: "That Google account isn't on the team. Ask Jean or Nataly to add it.",
  already_linked: "That profile is already linked to a different Google account.",
};

function LoginError() {
  const reason = useSearchParams().get("error");
  if (!reason) return null;
  return (
    <p className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
      {ERRORS[reason] ?? "Something went wrong signing in."}
    </p>
  );
}

/* Not prerendered. The Supabase client throws at build time when the env vars
   are missing, which would fail the whole deploy — including the landing page
   and the walkthrough, neither of which needs Supabase at all. Building the
   client on demand keeps a misconfigured environment contained to this page. */
export const dynamic = "force-dynamic";

export default function LoginPage() {
  async function signIn() {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-purple-100 via-pink-50 to-blue-100 px-4">
      <div className="w-full max-w-sm rounded-3xl bg-white/80 p-8 text-center shadow-xl backdrop-blur">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-200 text-2xl">
          ✨
        </div>
        <h1 className="text-xl font-semibold text-purple-900">RFW Task Space</h1>
        <p className="mt-1 text-sm text-purple-500">
          A calm home base for the team&apos;s tasks.
        </p>
        <button
          onClick={signIn}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-purple-500 px-4 py-3 text-sm font-medium text-white shadow-md transition hover:bg-purple-600"
        >
          Continue with Google
        </button>
        <Suspense fallback={null}>
          <LoginError />
        </Suspense>
      </div>
    </div>
  );
}
