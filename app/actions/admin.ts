"use server";

import { revalidatePath } from "next/cache";

import { getSession } from "@/lib/auth-helpers";
import { isObjectId } from "@/lib/board-validation";
import { prisma } from "@/lib/prisma";

export type AdminResult = { ok: true } | { ok: false; error: string };

/**
 * Admin-only Server Actions. Hiding the buttons for normal users is NOT the protection:
 * each action checks the role itself, so calling it directly as a USER still fails.
 */
type AdminCheck = { ok: false; error: string } | { ok: true; adminId: string };

async function adminOnly(): Promise<AdminCheck> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Your session has ended. Please log in again." };
  if (session.user.role !== "ADMIN") return { ok: false, error: "Only admins can do this." };
  return { ok: true, adminId: session.user.id };
}

/** Moderation: delete any user's board (its tasks, comments and favourites go with it). */
export async function adminDeleteBoardAction(boardId: string): Promise<AdminResult> {
  const check = await adminOnly();
  if (!check.ok) return check;
  if (!isObjectId(boardId)) return { ok: false, error: "Board not found." };

  const board = await prisma.board.findUnique({ where: { id: boardId }, select: { id: true } });
  if (!board) return { ok: false, error: "Board not found." };

  await prisma.board.delete({ where: { id: boardId } });
  revalidatePath("/admin");
  revalidatePath("/boards");
  return { ok: true };
}

/** Promote/demote a user role. An admin cannot change their own role. */
export async function adminSetRoleAction(userId: string, role: string): Promise<AdminResult> {
  const check = await adminOnly();
  if (!check.ok) return check;
  if (!isObjectId(userId)) return { ok: false, error: "User not found." };
  if (role !== "USER" && role !== "ADMIN" && role !== "MODERATOR") {
    return { ok: false, error: "Role must be USER, MODERATOR, or ADMIN." };
  }
  if (userId === check.adminId) return { ok: false, error: "You cannot change your own role." };

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) return { ok: false, error: "User not found." };

  await prisma.user.update({ where: { id: userId }, data: { role } });
  revalidatePath("/admin");
  revalidatePath("/team");
  return { ok: true };
}
