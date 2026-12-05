# Backend handoff contract

Everything below is stable and already on `master`. Build against it; ask Azlan before
changing shared files (`prisma/schema.prisma`, `lib/auth*.ts`, `lib/prisma.ts`,
`proxy.ts`).

## Database

- One shared client: `import { prisma } from "@/lib/prisma";`
- Never create another `new PrismaClient()`.
- One shared MongoDB cluster (Atlas). Get `.env` values from Azlan privately; they are
  never committed.
- After pulling schema changes: `bun run db:push` then `bun run db:generate`.
- Re-seed anytime: `bun run db:seed`.

### Enums

```prisma
enum Role     { USER ADMIN }
enum Status   { TODO IN_PROGRESS REVIEW DONE }
enum Priority { LOW MEDIUM HIGH }
```

Import from `@prisma/client` (`Role`, `Status`, `Priority`).

### Models and fields

```text
User      id, name, email(unique), emailVerified, image?, role, createdAt, updatedAt
Board     id, name, description, category, cover, ownerId, createdAt
Task      id, title, description, status, priority, dueDate, assignee?, tags[], boardId, createdById, createdAt
Comment   id, content, taskId, authorId, createdAt
Favorite  id, userId, boardId, createdAt   // unique (userId, boardId)
```

`assignee` is a free-text display name (kept for Assignment 3 compatibility), not a
relation.

## Auth helpers

All in `@/lib/auth-helpers`:

```ts
getSession()                 // current session or null (Server Components/Actions)
requireUser()                // session or redirect("/login")
requireAdmin()               // session or redirect("/403") for non-ADMIN
getSessionFromRequest(req)   // Route Handlers: read the session from request headers
```

Current user is `session.user` with `{ id, name, email, role }`. `role` is typed as
`Role | null | undefined` in some paths, so compare with `"ADMIN"`.

## Route handler pattern

Protected handlers must re-check the session and role server-side, even though
`proxy.ts` already ran:

```ts
import { getSessionFromRequest } from "@/lib/auth-helpers";

export async function GET(request: Request) {
  const session = await getSessionFromRequest(request);
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "ADMIN") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  // ...
}
```

For user-owned resources, scope the query and treat "not mine" as not found:

```ts
const board = await prisma.board.findFirst({
  where: { id, ownerId: session.user.id },
});
if (!board) {
  return Response.json({ error: "Board not found" }, { status: 404 });
}
```

Do not fetch first and compare ownership afterwards; do it in the `where` clause.
Never return another user's record just because the ID was guessed.

## Error shape and status codes

Every error response is exactly:

```json
{ "error": "Human readable message" }
```

No stack traces, no Prisma error objects, no password or session data.

| Status | When |
|---|---|
| 200 | successful read / update / delete |
| 201 | successful create |
| 400 | invalid body, query or ID format (validation failure) |
| 401 | no session |
| 403 | signed in but wrong role |
| 404 | missing record, or record not owned by the caller |
| 500 | unexpected server error (generic message only) |

## Input validation

- Validate types and lengths before touching Prisma.
- Reject empty or whitespace-only strings.
- Validate enum values against `Status` / `Priority`.
- Validate `dueDate` parses to a real date.
- Cap `limit` (e.g. 1–100, default 20) and require `page >= 1`.
- Shared helpers live in `lib/validation.ts` (`isValidEmail`, `safeCallbackUrl`).

## List endpoint query parameters

Use the same names everywhere:

| Param | Meaning |
|---|---|
| `q` | search text (title/name, case-insensitive) |
| `status` | `TODO` \| `IN_PROGRESS` \| `REVIEW` \| `DONE` |
| `priority` | `LOW` \| `MEDIUM` \| `HIGH` |
| `page` | 1-based page number |
| `limit` | page size |
| `sort` | field name, prefix `-` for descending (e.g. `-createdAt`) |

Example response for a list:

```json
{
  "items": [],
  "page": 1,
  "limit": 20,
  "total": 0,
  "totalPages": 1
}
```

## Server Actions

- Start the file with `"use server"`.
- Validate with the same rules as the route handlers.
- Call `requireUser()` / `requireAdmin()` inside the action, not only in the page.
- Call `revalidatePath()` for every page that shows the changed data.
- Return a small result object (e.g. `{ ok: true }` or `{ error: "..." }`); do not throw
  raw Prisma errors to the client.

## Pages that read the database

Mark them dynamic so Vercel does not prerender them at build time (there is no database
during the build):

```ts
export const dynamic = "force-dynamic";
```

Already applied to `/team`; apply it to any new page that calls Prisma outside a
request-time API.

## Sensitive data

- `Account.password` must never be selected or returned.
- Return only safe user fields: `id`, `name`, `email`, `role`, `createdAt`.
- Session tokens are cookie-only.

## Proxy

`proxy.ts` protects `/dashboard/:path*`, `/admin/:path*`, `/login`, `/register`. It is a
convenience and first check, not the authorisation boundary. Any new protected route needs
its own server-side check.

## Commands

```bash
bun run dev
bun run build
bun run db:push
bun run db:generate
bun run db:seed
```

## Test accounts

| Role | Email | Password |
|---|---|---|
| ADMIN | `admin@test.com` | `Admin@123` |
| USER | `user@test.com` | `User@123` |
| USER | `demo@test.com` | `Demo@123` |

## Git

- Work on a branch, open a PR, or push to `master` only after `bun run build` passes.
- Do not commit `.env`, `.next`, `node_modules`, or `package-lock.json`.
- Do not rename `proxy.ts`, `lib/prisma.ts`, or the auth helper exports without telling
  Azlan.
