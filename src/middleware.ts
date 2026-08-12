import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

/* Auth is off for the demo build: nothing is gated, and the app runs without
   any Supabase configuration at all. Flip this back to true (and set the two
   NEXT_PUBLIC_SUPABASE_* variables) to put the sign-in wall back up — the
   session-refresh logic underneath is untouched. */
const REQUIRE_SIGN_IN = false;

export async function middleware(request: NextRequest) {
  if (!REQUIRE_SIGN_IN) return NextResponse.next();
  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|html)$).*)",
  ],
};
