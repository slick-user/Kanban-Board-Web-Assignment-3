"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";

import { taskScope } from "@/lib/access";
import { getSession } from "@/lib/auth-helpers";
import { isObjectId } from "@/lib/board-validation";
import { toISODate } from "@/lib/kanban";
import { prisma } from "@/lib/prisma";
import type { TaskComment } from "@/types";

const COMMENT_LIMITS = { min: 2, max: 280 };

export type CommentResult = { ok: true; comment: TaskComment } | { ok: false; error: string };
export type DeleteCommentResult = { ok: true } | { ok: false; error: string };

async function currentCaller() {
  const session = await getSession();
  return session ? { id: session.user.id, name: session.user.name, isAdmin: session.user.role === "ADMIN" } : null;
}

/** Add a comment to a task on one of the caller's boards. The author is always the session user. */
export async function addCommentAction(taskId: string, content: string): Promise<CommentResult> {
  const caller = await currentCaller();
  if (!caller) return { ok: false, error: "Your session has ended. Please log in again." };
  if (!isObjectId(taskId)) return { ok: false, error: "Task not found." };

  const text = typeof content === "string" ? content.trim() : "";
  if (text.length < COMMENT_LIMITS.min) return { ok: false, error: `Write at least ${COMMENT_LIMITS.min} characters.` };
  if (text.length > COMMENT_LIMITS.max) return { ok: false, error: `Keep it under ${COMMENT_LIMITS.max} characters.` };

  const task = await prisma.task.findFirst({ where: { id: taskId, ...taskScope(caller) }, select: { id: true, boardId: true } });
  if (!task) return { ok: false, error: "Task not found." };

  const comment = await prisma.comment.create({
    data: { content: text, taskId, authorId: caller.id },
    select: { id: true, createdAt: true },
  });
  revalidatePath(`/boards/${task.boardId}/tasks/${taskId}`);
  return {
    ok: true,
    comment: { id: comment.id, taskId, author: caller.name, text, createdAt: toISODate(comment.createdAt), canDelete: true },
  };
}

/** Delete a comment: allowed for its author, the board's owner, or an admin. */
export async function deleteCommentAction(commentId: string): Promise<DeleteCommentResult> {
  const caller = await currentCaller();
  if (!caller) return { ok: false, error: "Your session has ended. Please log in again." };
  if (!isObjectId(commentId)) return { ok: false, error: "Comment not found." };

  // The permission rule is part of the query, so a comment you can't delete is "not found"
  const where: Prisma.CommentWhereInput = caller.isAdmin
    ? { id: commentId }
    : { id: commentId, OR: [{ authorId: caller.id }, { task: { board: { ownerId: caller.id } } }] };
  const comment = await prisma.comment.findFirst({ where, select: { id: true, task: { select: { id: true, boardId: true } } } });
  if (!comment) return { ok: false, error: "Comment not found." };

  await prisma.comment.delete({ where: { id: commentId } });
  revalidatePath(`/boards/${comment.task.boardId}/tasks/${comment.task.id}`);
  return { ok: true };
}
