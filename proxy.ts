import { NextResponse, type NextRequest } from "next/server";

import { auth } from "@/lib/auth";

const AUTH_PAGES = ["/login", "/register"];
const PROTECTED_PREFIXES = ["/dashboard", "/admin", "/moderator"];
const ADMIN_PREFIX = "/admin";
const MODERATOR_PREFIX = "/moderator";

function startsWithPath(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const isAuthPage = AUTH_PAGES.some((page) => startsWithPath(pathname, page));
  const isProtected = PROTECTED_PREFIXES.some((prefix) =>
    startsWithPath(pathname, prefix),
  );
  const isAdminArea = startsWithPath(pathname, ADMIN_PREFIX);
  const isModeratorArea = startsWithPath(pathname, MODERATOR_PREFIX);

  if (!isAuthPage && !isProtected) {
    return NextResponse.next();
  }

  const session = await auth.api
    .getSession({ headers: request.headers })
    .catch(() => null);

  // Anonymous users cannot reach protected areas.
  if (isProtected && !session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  // Signed-in users should not see login/register again.
  if (isAuthPage && session) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  const role = session?.user.role;

  // Admin area is ADMIN only.
  if (isAdminArea && role !== "ADMIN") {
    return NextResponse.redirect(new URL("/403", request.url));
  }

  // Moderator area allows MODERATOR and ADMIN (admins retain all access).
  if (isModeratorArea && role !== "MODERATOR" && role !== "ADMIN") {
    return NextResponse.redirect(new URL("/403", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/moderator/:path*", "/login", "/register"],
};
