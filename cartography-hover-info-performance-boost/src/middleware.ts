import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, parseSessionToken } from "@/lib/session-token";
import { canAccessRoute, type UserRole } from "@/lib/auth-types";

/**
 * Redirection serveur immédiate :
 * - connecté + / ou /login → /dashboard
 * - non connecté + /dashboard/* → /login
 * - connecté sans droit sur la route → /dashboard
 */
export async function middleware(request: NextRequest) {
  const raw = request.cookies.get(SESSION_COOKIE)?.value;
  const session = await parseSessionToken(raw);
  const { pathname } = request.nextUrl;

  const isLoggedIn = Boolean(session);
  const isLogin = pathname === "/login";
  const isHome = pathname === "/";
  const isDashboard =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/");

  if (isLoggedIn && (isLogin || isHome)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (!isLoggedIn && isDashboard) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (!isLoggedIn && isHome) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (isLoggedIn && isDashboard && session) {
    const role = session.role as UserRole;
    if (!canAccessRoute(role, pathname)) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/dashboard/:path*"],
};
