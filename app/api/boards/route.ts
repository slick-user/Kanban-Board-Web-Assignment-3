import type { Prisma } from "@prisma/client";

import { boardScope } from "@/lib/access";
import { badRequest, getCaller, handle, readJson, unauthorized } from "@/lib/api";
import { contains, parseBoardInput, parseListQuery, type BoardInput } from "@/lib/board-validation";
import { prisma } from "@/lib/prisma";
import { boardSelect } from "@/lib/selects";

/**
 * GET /api/boards?q=&category=&page=&limit=&sort=
 * Lists the caller's boards (every board for an ADMIN), with search, filter and pagination.
 */
export const GET = handle(async (request: Request) => {
  const caller = await getCaller(request);
  if (!caller) return unauthorized();

  const parsed = parseListQuery(new URL(request.url).searchParams, ["name", "createdAt", "category"]);
  if (parsed.errors) return badRequest(parsed.errors);
  const { q, page, limit, category, orderBy } = parsed.data;

  const where: Prisma.BoardWhereInput = {
    ...boardScope(caller),
    ...(category ? { category } : {}),
    ...(q ? { OR: [{ name: contains(q) }, { description: contains(q) }] } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.board.findMany({ where, orderBy, skip: (page - 1) * limit, take: limit, select: boardSelect }),
    prisma.board.count({ where }),
  ]);

  return Response.json({ items, page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) });
});

/** POST /api/boards  body: { name, description, category, cover? }  → 201 with the new board */
export const POST = handle(async (request: Request) => {
  const caller = await getCaller(request);
  if (!caller) return unauthorized();

  const parsed = parseBoardInput(await readJson(request));
  if (parsed.errors) return badRequest(parsed.errors);
  const input = parsed.data as BoardInput;

  // ownerId always comes from the session, never from the request body
  const board = await prisma.board.create({
    data: { ...input, ownerId: caller.id },
    select: boardSelect,
  });
  return Response.json(board, { status: 201 });
});
