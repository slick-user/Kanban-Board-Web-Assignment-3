import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

export type Session = Awaited<ReturnType<typeof auth.api.getSession>>;
export type SessionUser = NonNullable<Session>["user"];

/** Read the current session in Server Components, Server Actions and Route Handlers. */
export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

/** Server Component / Server Action guard: send anonymous users to login. */
export async function requireUser(): Promise<NonNullable<Session>> {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

/** Server Component / Server Action guard: ADMIN only. */
export async function requireAdmin(): Promise<NonNullable<Session>> {
  const session = await requireUser();
  if (session.user.role !== "ADMIN") {
    redirect("/403");
  }
  return session;
}

/** Route Handler helper: read the session from the incoming request headers. */
export async function getSessionFromRequest(request: Request) {
  return auth.api.getSession({ headers: request.headers });
}

/**
 * Route Handler authorisation pattern:
 *   const session = await getSessionFromRequest(request);
 *   if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
 *   if (session.user.role !== "ADMIN") return Response.json({ error: "Forbidden" }, { status: 403 });
 */
