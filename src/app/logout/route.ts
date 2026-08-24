import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/* POST only. A GET here would let a prefetch, a link scanner or a stray
   preload sign someone out without them ever clicking. */
export async function POST(request: Request) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/login", request.url), { status: 303 });
}
