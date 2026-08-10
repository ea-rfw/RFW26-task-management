"use client";

import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const supabase = createClient();

  async function signIn() {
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
      </div>
    </div>
  );
}
