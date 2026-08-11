import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { claimUser } from "./actions";
import { AVATAR_COLORS } from "@/lib/colors";
import type { AppUser } from "@/types/db";

export default async function LinkAccountPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: alreadyLinked } = await supabase
    .from("users")
    .select("id")
    .eq("auth_user_id", user.id)
    .maybeSingle();
  if (alreadyLinked) redirect("/");

  const { data: unclaimed } = await supabase
    .from("users")
    .select("*")
    .is("auth_user_id", null)
    .order("name")
    .returns<AppUser[]>();

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-purple-100 via-pink-50 to-blue-100 px-4">
      <div className="w-full max-w-md rounded-3xl bg-white/90 p-8 shadow-xl backdrop-blur">
        <h1 className="text-lg font-semibold text-purple-900">Who are you?</h1>
        <p className="mt-1 text-sm text-purple-500">
          Signed in as {user.email}. This is a one-time step to link your Google
          account to your placeholder profile.
        </p>
        <div className="mt-6 space-y-2">
          {unclaimed && unclaimed.length > 0 ? (
            unclaimed.map((u) => (
              <form key={u.id} action={claimUser.bind(null, u.id)}>
                <button
                  type="submit"
                  className="flex w-full items-center gap-3 rounded-2xl border border-purple-100 bg-white px-4 py-3 text-left shadow-sm transition hover:border-purple-300 hover:shadow-md"
                >
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold text-white"
                    style={{ background: AVATAR_COLORS[u.avatar_color]?.solid ?? "#a78bfa" }}
                  >
                    {u.name.charAt(0)}
                  </span>
                  <span className="font-medium text-gray-700">{u.name}</span>
                </button>
              </form>
            ))
          ) : (
            <p className="rounded-2xl bg-purple-50 px-4 py-3 text-sm text-purple-600">
              No unclaimed profiles left. Ask a Super Admin to add you.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
