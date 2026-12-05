import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";

import type { Caller } from "@/lib/api";
import { getSession } from "@/lib/auth-helpers";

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
