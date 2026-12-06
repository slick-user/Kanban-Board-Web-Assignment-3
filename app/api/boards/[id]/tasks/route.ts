import type { Prisma } from "@prisma/client";

import { boardScope } from "@/lib/access";
import { badRequest, getCaller, handle, notFound, readJson, unauthorized } from "@/lib/api";
import { contains, isObjectId, isPastDate, parseListQuery, parseTaskInput, type TaskInput } from "@/lib/board-validation";
import { prisma } from "@/lib/prisma";
import { taskSelect } from "@/lib/selects";

interface Ctx {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/boards/:id/tasks?q=&status=&priority=&page=&limit=&sort=
 * Tasks on one of the caller's boards, with search, filters and pagination.
 */
export const GET = handle(async (request: Request, { params }: Ctx) => {
  const caller = await getCaller(request);
  if (!caller) return unauthorized();
  const { id } = await params;
  if (!isObjectId(id)) return badRequest({ id: "Invalid board id." });

  const parsed = parseListQuery(new URL(request.url).searchParams, ["title", "dueDate", "createdAt", "priority", "status"]);
  if (parsed.errors) return badRequest(parsed.errors);
  const { q, page, limit, status, priority, orderBy } = parsed.data;

  const board = await prisma.board.findFirst({ where: { id, ...boardScope(caller) }, select: { id: true } });
  if (!board) return notFound("Board");

  const where: Prisma.TaskWhereInput = {
    boardId: id,
    ...(status ? { status } : {}),
    ...(priority ? { priority } : {}),
    ...(q ? { OR: [{ title: contains(q) }, { tags: { has: q.toLowerCase() } }] } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.task.findMany({ where, orderBy, skip: (page - 1) * limit, take: limit, select: taskSelect }),
    prisma.task.count({ where }),
  ]);
  return Response.json({ items, page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) });
});

/** POST /api/boards/:id/tasks  body: { title, priority, dueDate, description?, status?, assignee?, tags? } */
export const POST = handle(async (request: Request, { params }: Ctx) => {
  const caller = await getCaller(request);
  if (!caller) return unauthorized();
  const { id } = await params;
  if (!isObjectId(id)) return badRequest({ id: "Invalid board id." });

  const parsed = parseTaskInput(await readJson(request));
  if (parsed.errors) return badRequest(parsed.errors);
  const input = parsed.data as TaskInput;
  if (isPastDate(input.dueDate)) return badRequest({ dueDate: "The due date cannot be in the past." });

  const board = await prisma.board.findFirst({ where: { id, ...boardScope(caller) }, select: { id: true } });
  if (!board) return notFound("Board");

  const task = await prisma.task.create({
    data: { ...input, boardId: id, createdById: caller.id },
    select: taskSelect,
  });
  return Response.json(task, { status: 201 });
});
