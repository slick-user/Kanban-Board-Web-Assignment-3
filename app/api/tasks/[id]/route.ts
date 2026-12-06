import { taskScope } from "@/lib/access";
import { badRequest, getCaller, handle, notFound, readJson, unauthorized } from "@/lib/api";
import { isObjectId, parseTaskInput } from "@/lib/board-validation";
import { prisma } from "@/lib/prisma";
import { taskSelect } from "@/lib/selects";

interface Ctx {
  params: Promise<{ id: string }>;
}

/** GET /api/tasks/:id  → one task (404 if missing or on someone else's board) */
export const GET = handle(async (request: Request, { params }: Ctx) => {
  const caller = await getCaller(request);
  if (!caller) return unauthorized();
  const { id } = await params;
  if (!isObjectId(id)) return badRequest({ id: "Invalid task id." });

  const task = await prisma.task.findFirst({ where: { id, ...taskScope(caller) }, select: taskSelect });
  if (!task) return notFound("Task");
  return Response.json(task);
});

/**
 * PATCH /api/tasks/:id  body: any of { title, description, status, priority, dueDate, assignee, tags }
 * Moving a task between columns is a PATCH with { "status": "DONE" }.
 */
export const PATCH = handle(async (request: Request, { params }: Ctx) => {
  const caller = await getCaller(request);
  if (!caller) return unauthorized();
  const { id } = await params;
  if (!isObjectId(id)) return badRequest({ id: "Invalid task id." });

  const parsed = parseTaskInput(await readJson(request), { partial: true });
  if (parsed.errors) return badRequest(parsed.errors);

  const existing = await prisma.task.findFirst({ where: { id, ...taskScope(caller) }, select: { id: true } });
  if (!existing) return notFound("Task");

  const task = await prisma.task.update({ where: { id }, data: parsed.data, select: taskSelect });
  return Response.json(task);
});

/** DELETE /api/tasks/:id  → its comments are deleted with it (cascade) */
export const DELETE = handle(async (request: Request, { params }: Ctx) => {
  const caller = await getCaller(request);
  if (!caller) return unauthorized();
  const { id } = await params;
  if (!isObjectId(id)) return badRequest({ id: "Invalid task id." });

  const existing = await prisma.task.findFirst({ where: { id, ...taskScope(caller) }, select: { id: true } });
  if (!existing) return notFound("Task");

  await prisma.task.delete({ where: { id } });
  return Response.json({ ok: true, id });
});
