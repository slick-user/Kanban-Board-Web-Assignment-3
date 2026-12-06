import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";

import { auth } from "@/lib/auth";

export type Session = Awaited<ReturnType<typeof auth.api.getSession>>;
export type SessionUser = NonNullable<Session>["user"];
export type AppRole = Role;

export function isRole(value: unknown): value is AppRole {
  return value === "USER" || value === "ADMIN" || value === "MODERATOR";
}

export function hasRole(user: { role?: unknown } | null | undefined, roles: AppRole[]): boolean {
  return isRole(user?.role) && roles.includes(user.role);
}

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
  if (!hasRole(session.user, ["ADMIN"])) {
    redirect("/403");
  }
  return session;
}

/** Server Component / Server Action guard: MODERATOR or ADMIN. */
export async function requireModerator(): Promise<NonNullable<Session>> {
  const session = await requireUser();
  if (!hasRole(session.user, ["MODERATOR", "ADMIN"])) {
    redirect("/403");
  }
  return session;
}

/** Route Handler helper: read the session from the incoming request headers. */
export async function getSessionFromRequest(request: Request) {
  return auth.api.getSession({ headers: request.headers });
}

export function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function requireApiUser(request: Request) {
  const session = await getSessionFromRequest(request);
  if (!session) return { error: jsonError("Unauthorized", 401) as Response };
  return { session };
}

export async function requireApiRole(request: Request, roles: AppRole[]) {
  const result = await requireApiUser(request);
  if ("error" in result) return result;
  if (!hasRole(result.session.user, roles)) {
    return { error: jsonError("Forbidden", 403) as Response };
  }
  return result;
}

/**
 * Route Handler authorisation pattern:
 *   const session = await getSessionFromRequest(request);
 *   if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
 *   if (!hasRole(session.user, ["ADMIN"])) return Response.json({ error: "Forbidden" }, { status: 403 });
 */
