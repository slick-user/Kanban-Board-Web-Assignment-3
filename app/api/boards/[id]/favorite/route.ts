import { boardScope } from "@/lib/access";
import { badRequest, getCaller, handle, notFound, unauthorized } from "@/lib/api";
import { isObjectId } from "@/lib/board-validation";
import { prisma } from "@/lib/prisma";

interface Ctx {
  params: Promise<{ id: string }>;
}

/** Shared checks: logged in (401), valid id (400), board visible to the caller (404). */
type Resolved = { ok: false; response: Response } | { ok: true; callerId: string; boardId: string };

async function resolve(request: Request, params: Ctx["params"]): Promise<Resolved> {
  const caller = await getCaller(request);
  if (!caller) return { ok: false, response: unauthorized() };
  const { id } = await params;
  if (!isObjectId(id)) return { ok: false, response: badRequest({ id: "Invalid board id." }) };
  const board = await prisma.board.findFirst({ where: { id, ...boardScope(caller) }, select: { id: true } });
  if (!board) return { ok: false, response: notFound("Board") };
  return { ok: true, callerId: caller.id, boardId: id };
}

/** POST /api/boards/:id/favorite  → star the board for the caller (201) */
export const POST = handle(async (request: Request, { params }: Ctx) => {
  const r = await resolve(request, params);
  if (!r.ok) return r.response;
  const favorite = await prisma.favorite.upsert({
    where: { userId_boardId: { userId: r.callerId, boardId: r.boardId } },
    create: { userId: r.callerId, boardId: r.boardId },
    update: {},
    select: { id: true, boardId: true, createdAt: true },
  });
  return Response.json(favorite, { status: 201 });
});

/** DELETE /api/boards/:id/favorite  → remove the star */
export const DELETE = handle(async (request: Request, { params }: Ctx) => {
  const r = await resolve(request, params);
  if (!r.ok) return r.response;
  await prisma.favorite.deleteMany({ where: { userId: r.callerId, boardId: r.boardId } });
  return Response.json({ ok: true, boardId: r.boardId });
});
