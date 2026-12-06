import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";

import type { Caller } from "@/lib/api";
import { getSession, getSessionFromRequest, hasRole, jsonError, type AppRole } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

/**
 * Ownership rules for boards and tasks, written once and used by pages, Route Handlers
 * and Server Actions:
 *   - a USER sees and changes only boards they own (and the tasks on them)
 *   - an ADMIN sees and changes everything
 * The rule goes inside the Prisma `where`, so a record the caller does not own is simply
 * "not found" (404). Guessing another board's ID never returns it.
 */

export function boardScope(caller: Caller): Prisma.BoardWhereInput {
  return caller.isAdmin ? {} : { ownerId: caller.id };
}

export function taskScope(caller: Caller): Prisma.TaskWhereInput {
  return caller.isAdmin ? {} : { board: { ownerId: caller.id } };
}

/**
 * Page guard for the board pages. Like requireUser(), but sends the user back to the page
 * they wanted after logging in. (proxy.ts only covers /dashboard and /admin, so the boards
 * pages check here themselves.)
 */
export async function requireCallerFor(path: string): Promise<Caller & { name: string }> {
  const session = await getSession();
  if (!session) redirect(`/login?callbackUrl=${encodeURIComponent(path)}`);
  return { id: session.user.id, name: session.user.name, isAdmin: session.user.role === "ADMIN" };
}

export async function getOwnedBoard(boardId: string, userId: string) {
  return prisma.board.findFirst({ where: { id: boardId, ownerId: userId } });
}

export async function requireOwnedBoard(boardId: string) {
  const session = await getSession();
  if (!session) return { error: "Unauthorized" as const };
  const board = await getOwnedBoard(boardId, session.user.id);
  if (!board) return { error: "Not found" as const };
  return { session, board };
}

export async function requireApiOwnedBoard(request: Request, boardId: string) {
  const session = await getSessionFromRequest(request);
  if (!session) return { error: jsonError("Unauthorized", 401) as Response };
  const board = await getOwnedBoard(boardId, session.user.id);
  if (!board) {
    // Hide existence of boards the caller does not own.
    return { error: jsonError("Board not found", 404) as Response };
  }
  return { session, board };
}

export function canModerate(role: unknown): boolean {
  return hasRole({ role }, ["MODERATOR", "ADMIN"]);
}

export function canAdmin(role: unknown): boolean {
  return hasRole({ role }, ["ADMIN"]);
}

export function roleLabel(role: AppRole | string | null | undefined): string {
  if (role === "ADMIN") return "ADMIN";
  if (role === "MODERATOR") return "MODERATOR";
  return "USER";
}
