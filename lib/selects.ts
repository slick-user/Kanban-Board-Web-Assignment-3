import type { Prisma } from "@prisma/client";

/**
 * The exact fields the API returns. Using Prisma `select` everywhere means nothing
 * sensitive (emails of other users, auth data) can leak by accident.
 */

/** A board, its owner's id + name only, and how many tasks it has. */
export const boardSelect = {
  id: true,
  name: true,
  description: true,
  category: true,
  cover: true,
  createdAt: true,
  owner: { select: { id: true, name: true } },
  _count: { select: { tasks: true } },
} satisfies Prisma.BoardSelect;

/** A task with the name of the user who created it. */
export const taskSelect = {
  id: true,
  title: true,
  description: true,
  status: true,
  priority: true,
  dueDate: true,
  assignee: true,
  tags: true,
  boardId: true,
  createdAt: true,
  createdById: true,
  createdBy: { select: { id: true, name: true } },
} satisfies Prisma.TaskSelect;
