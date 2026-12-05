"use server";

import { revalidatePath } from "next/cache";

import { taskScope, boardScope } from "@/lib/access";
import { getSession } from "@/lib/auth-helpers";
import { isObjectId, isPastDate, parseTaskInput, type FieldErrors, type TaskInput } from "@/lib/board-validation";
import { toUiTask } from "@/lib/kanban";
import { prisma } from "@/lib/prisma";
import type { Task } from "@/types";

/**
 * Server Actions for tasks, called from the Kanban board (a Client Component).
 * Each one checks the session and ownership ON THE SERVER, validates with the same rules
 * as the API, and returns a small result object instead of throwing.
 */

export type TaskResult = { ok: true; task: Task } | { ok: false; error: string; fields?: FieldErrors };
export type DeleteResult = { ok: true } | { ok: false; error: string };

/** Fields the board form sends (lower-case enums, YYYY-MM-DD date). */
export interface TaskFormValues {
  title?: string;
  description?: string;
  priority?: string;
  status?: string;
  assignee?: string;
  dueDate?: string;
  tags?: string[];
}

async function currentCaller() {
  const session = await getSession();
  return session ? { id: session.user.id, isAdmin: session.user.role === "ADMIN" } : null;
}

function refresh(boardId: string) {
  revalidatePath(`/boards/${boardId}`);
  revalidatePath("/dashboard");
}

const LOGIN_ERROR = { ok: false as const, error: "Your session has ended. Please log in again." };

export async function createTaskAction(boardId: string, values: TaskFormValues): Promise<TaskResult> {
  const caller = await currentCaller();
  if (!caller) return LOGIN_ERROR;
  if (!isObjectId(boardId)) return { ok: false, error: "Board not found." };

  const parsed = parseTaskInput(values);
  if (parsed.errors) return { ok: false, error: "Please fix the highlighted fields.", fields: parsed.errors };
  const input = parsed.data as TaskInput;
  if (isPastDate(input.dueDate)) return { ok: false, error: "Please fix the highlighted fields.", fields: { dueDate: "The due date cannot be in the past." } };

  // The board must belong to the caller (or the caller is an admin)
  const board = await prisma.board.findFirst({ where: { id: boardId, ...boardScope(caller) }, select: { id: true } });
  if (!board) return { ok: false, error: "Board not found." };

  const task = await prisma.task.create({ data: { ...input, boardId, createdById: caller.id } });
  refresh(boardId);
  return { ok: true, task: toUiTask(task) };
}

/** Edit any fields of a task. Also used for priority changes from the card. */
export async function updateTaskAction(taskId: string, values: TaskFormValues): Promise<TaskResult> {
  const caller = await currentCaller();
  if (!caller) return LOGIN_ERROR;
  if (!isObjectId(taskId)) return { ok: false, error: "Task not found." };

  const parsed = parseTaskInput(values, { partial: true });
  if (parsed.errors) return { ok: false, error: "Please fix the highlighted fields.", fields: parsed.errors };

  const existing = await prisma.task.findFirst({ where: { id: taskId, ...taskScope(caller) }, select: { id: true } });
  if (!existing) return { ok: false, error: "Task not found." };

  const task = await prisma.task.update({ where: { id: taskId }, data: parsed.data });
  refresh(task.boardId);
  return { ok: true, task: toUiTask(task) };
}

/** Move a task to another column (drag and drop, the column select, or the right-click menu). */
export async function moveTaskAction(taskId: string, status: string): Promise<TaskResult> {
  return updateTaskAction(taskId, { status });
}

export async function deleteTaskAction(taskId: string): Promise<DeleteResult> {
  const caller = await currentCaller();
  if (!caller) return LOGIN_ERROR;
  if (!isObjectId(taskId)) return { ok: false, error: "Task not found." };

  const existing = await prisma.task.findFirst({
    where: { id: taskId, ...taskScope(caller) },
    select: { id: true, boardId: true },
  });
  if (!existing) return { ok: false, error: "Task not found." };

  await prisma.task.delete({ where: { id: taskId } });
  refresh(existing.boardId);
  return { ok: true };
}
