"use server";

import { revalidatePath } from "next/cache";

import { boardScope } from "@/lib/access";
import { getSession } from "@/lib/auth-helpers";
import { isObjectId } from "@/lib/board-validation";
import { prisma } from "@/lib/prisma";

export type FavoriteResult = { ok: true; favorite: boolean } | { ok: false; error: string };

/**
 * Star or un-star a board for the logged-in user.
 * Favorite is the join collection of the User <-> Board many-to-many relation;
 * the unique (userId, boardId) index stops duplicates.
 */
export async function toggleFavoriteAction(boardId: string, favorite: boolean): Promise<FavoriteResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Your session has ended. Please log in again." };
  if (!isObjectId(boardId)) return { ok: false, error: "Board not found." };

  const caller = { id: session.user.id, isAdmin: session.user.role === "ADMIN" };
  // You can only star a board you are allowed to see
  const board = await prisma.board.findFirst({ where: { id: boardId, ...boardScope(caller) }, select: { id: true } });
  if (!board) return { ok: false, error: "Board not found." };

  const key = { userId_boardId: { userId: caller.id, boardId } };
  if (favorite) {
    // upsert: starring twice is harmless
    await prisma.favorite.upsert({ where: key, create: { userId: caller.id, boardId }, update: {} });
  } else {
    await prisma.favorite.deleteMany({ where: { userId: caller.id, boardId } });
  }

  revalidatePath("/boards");
  revalidatePath("/dashboard");
  return { ok: true, favorite };
}
