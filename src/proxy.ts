// Request proxy (formerly "middleware" in Next.js < 16).
// Optimistic route protection only: it checks whether a session cookie exists and redirects
// visitors around the app shell. Real authentication and authorization always happen on the
// server in src/lib/auth.ts (requireUser) and src/lib/access.ts.

import { NextResponse, type NextRequest } from "next/server";
import { hasSessionToken } from "@/lib/session-token";

const PROTECTED_PREFIXES = ["/dashboard", "/profile"];
const GUEST_ONLY_PATHS = ["/login", "/register"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSessionCookie = hasSessionToken((name) => request.cookies.get(name)?.value);

  if (!hasSessionCookie && PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = pathname === "/dashboard" ? "" : `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }

  if (hasSessionCookie && GUEST_ONLY_PATHS.includes(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/profile", "/login", "/register"],
};
