import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  /* Only the sign-in flow itself is public. The app root holds real task data,
     so it is behind the wall along with everything else.

     /design-check renders the design from a JSON fixture instead of the
     database and exists only when RFW_FIXTURE points at one, which is never
     the case in production -- without it the route does not resolve at all. */
  const isPublic =
    path.startsWith("/login") ||
    path.startsWith("/logout") ||
    (path.startsWith("/design-check") && !!process.env.RFW_FIXTURE);

  if (!user && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (user && path === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return response;
}
