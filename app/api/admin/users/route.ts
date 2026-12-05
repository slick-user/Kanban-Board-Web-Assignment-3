import { getCaller, handle, jsonError, unauthorized } from "@/lib/api";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/admin/users  (ADMIN only)
 *   no session      → 401 { "error": "You must be logged in" }
 *   USER session    → 403 { "error": "Admins only" }
 *   ADMIN session   → 200 list of users (safe fields only: never passwords or sessions)
 */
export const GET = handle(async (request: Request) => {
  const caller = await getCaller(request);
  if (!caller) return unauthorized();
  if (!caller.isAdmin) return jsonError("Admins only", 403);

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      _count: { select: { boards: true, tasks: true, comments: true } },
    },
  });
  return Response.json({ items: users, total: users.length });
});
