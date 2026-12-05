import { boardScope } from "@/lib/access";
import { badRequest, getCaller, handle, notFound, readJson, unauthorized } from "@/lib/api";
import { isObjectId, parseBoardInput } from "@/lib/board-validation";
import { prisma } from "@/lib/prisma";
import { boardSelect, taskSelect } from "@/lib/selects";

interface Ctx {
  params: Promise<{ id: string }>;
}

/** Validates the id, then finds the board only if the caller may see it. */
async function findOwnBoard(id: string, caller: { id: string; isAdmin: boolean }) {
  return prisma.board.findFirst({ where: { id, ...boardScope(caller) }, select: { id: true } });
}

/** GET /api/boards/:id  → the board with its tasks (404 if missing or not yours) */
export const GET = handle(async (request: Request, { params }: Ctx) => {
  const caller = await getCaller(request);
  if (!caller) return unauthorized();
  const { id } = await params;
  if (!isObjectId(id)) return badRequest({ id: "Invalid board id." });

  const board = await prisma.board.findFirst({
    where: { id, ...boardScope(caller) },
    select: {
      ...boardSelect,
      tasks: { orderBy: { createdAt: "asc" }, select: taskSelect },
    },
  });
  if (!board) return notFound("Board");
  return Response.json(board);
});

/** PATCH /api/boards/:id  body: any of { name, description, category, cover } */
export const PATCH = handle(async (request: Request, { params }: Ctx) => {
  const caller = await getCaller(request);
  if (!caller) return unauthorized();
  const { id } = await params;
  if (!isObjectId(id)) return badRequest({ id: "Invalid board id." });

  const parsed = parseBoardInput(await readJson(request), { partial: true });
  if (parsed.errors) return badRequest(parsed.errors);

  if (!(await findOwnBoard(id, caller))) return notFound("Board");
  const board = await prisma.board.update({ where: { id }, data: parsed.data, select: boardSelect });
  return Response.json(board);
});

/** DELETE /api/boards/:id  → its tasks, comments and favourites go with it (cascade) */
export const DELETE = handle(async (request: Request, { params }: Ctx) => {
  const caller = await getCaller(request);
  if (!caller) return unauthorized();
  const { id } = await params;
  if (!isObjectId(id)) return badRequest({ id: "Invalid board id." });

  if (!(await findOwnBoard(id, caller))) return notFound("Board");
  await prisma.board.delete({ where: { id } });
  return Response.json({ ok: true, id });
});
