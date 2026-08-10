"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export async function claimUser(userId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase
    .from("users")
    .update({ auth_user_id: user.id })
    .eq("id", userId)
    .is("auth_user_id", null);

  if (error) throw new Error(error.message);

  redirect("/");
}
