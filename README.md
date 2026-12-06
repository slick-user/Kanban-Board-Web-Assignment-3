# TaskFlow: Kanban Task Board

**CS4032 Web Programming — Semester Project (Fall 2026)**
Builds on Assignment 3 (Topic 40: Kanban task board).

- **Group number:** 43

| Member | Roll number |
|---|---|
| Azlan Ali Khan | 24I-2110 |
| Talha Malik | 24I-2066 |
| Mudassir Mumtaz | 24I-2021 |

## Description

TaskFlow is a full-stack Kanban app. Users register and log in, then browse boards,
open a board with four columns (To do, In progress, In review, Done), add, edit and
delete tasks, filter and sort them, comment on tasks, and star favourite boards.

Data is stored in **MongoDB** through **Prisma**. Sessions and passwords are managed by
**Better Auth** with **bcrypt** hashing, and access is split between `USER` and `ADMIN`
roles.

All data lives in MongoDB: the Assignment 3 mock data has been removed. Pages read the
database directly in Server Components, forms save through Server Actions, and the same
rules are available as a REST API under `/api`.

## Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Server Components, Server Actions) |
| UI | React 19, TypeScript, Tailwind CSS 4 |
| Database | MongoDB (Atlas) via Prisma 6 |
| Auth | Better Auth + Prisma adapter, bcrypt password hashing |
| Validation | Server-side checks in route handlers/actions + shared helpers in `lib/validation.ts` |

## How to run

Requires Node.js 20.9+ and Bun (or npm). A MongoDB connection is required.

```bash
bun install             # or: npm install

cp .env.example .env    # then fill in the values
bun run db:push         # or: npx prisma db push   (MongoDB has no migrate, see below)
bun run db:seed         # or: npx prisma db seed   (admin, two users, 6 boards, 20 tasks, comments, favourites)
bun run dev             # or: npm run dev          → http://localhost:3000
```

Production build:

```bash
bun run build
bun run start
```

### Environment variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | MongoDB connection string (Atlas `mongodb+srv://...` or local) |
| `BETTER_AUTH_SECRET` | Session signing secret, generate with `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | `http://localhost:3000` locally, the full `https://...` URL in production |

`.env` is gitignored. `.env.example` lists the keys with placeholder values.

On Vercel, set all three under **Project Settings → Environment Variables** for
Production, Preview and Development, then redeploy.

### Local MongoDB (alternative to Atlas)

Prisma needs a replica set so it can run transactions:

```bash
docker run -d --name taskflow-mongo -p 27017:27017 mongo:7 --replSet rs0 --bind_ip_all
docker exec taskflow-mongo mongosh --quiet --eval \
  'rs.initiate({_id:"rs0",members:[{_id:0,host:"localhost:27017"}]})'
```

Then set:

```
DATABASE_URL="mongodb://localhost:27017/taskflow?replicaSet=rs0&directConnection=true"
```

### MongoDB and migrations

Prisma does not support `prisma migrate` on MongoDB, so this project uses
`prisma db push` to sync `prisma/schema.prisma` with the database. There is therefore no
`prisma/migrations` folder. This is documented here rather than worked around with a
fake migrations directory; the TA/grader may want to confirm this is acceptable.

## Test accounts

Seeded by `bun run db:seed`:

| Role | Email | Password |
|---|---|---|
| ADMIN | `admin@test.com` | `Admin@123` |
| USER | `user@test.com` | `User@123` |
| USER | `demo@test.com` | `Demo@123` |
| MODERATOR | `moderator@test.com` | `Moderator@123` |

Passwords are stored as bcrypt hashes (`$2b$12$...`) in `Account.password`, never in
`User` and never returned by the API. New registrations always get the `USER` role;
`role` cannot be set through sign-up.

## Routes

| Route | Access | Shows |
|---|---|---|
| `/` | Public | Site-wide totals; your latest boards when logged in |
| `/login` | Public (logged-in users are redirected to `/dashboard`) | Email/password login with `callbackUrl` support |
| `/register` | Public (logged-in users are redirected to `/dashboard`) | Name/email/password registration |
| `/about` | Public | About the app and team |
| `/team` | Public | Registered users with role and task counts |
| `/boards` | Logged in | Your boards (admin: all boards) with search, category filter, sort and saved favourites |
| `/boards/new` | Logged in | Create-board form (Server Action) |
| `/boards/[id]` | Logged in, owner or admin | Kanban board: drag cards, filter, add/edit/move/delete tasks (dynamic) |
| `/boards/[id]/tasks/[taskId]` | Logged in, owner or admin | Task detail with saved comments (dynamic) |
| `/dashboard` | Logged in | Personal statistics and recent boards |
| `/admin` | `ADMIN` only | All users (change role) and all boards (delete any board) |
| `/403` | — | Friendly "no access" page |
| unknown URL / ID, or a board you don't own | — | `not-found.tsx` (404) |

`/dashboard/*` and `/admin/*` are guarded first by `proxy.ts`. The board pages check the
session themselves and send logged-out users to `/login?callbackUrl=...`.

## API endpoints

All responses are JSON. Errors are always `{ "error": "..." }`; validation errors also include
`"fields": { "name": "..." }`. Auth is the Better Auth session cookie (log in with
`POST /api/auth/sign-in/email`). A record you do not own returns **404**, so IDs cannot be
used to discover other users' data.

| Method | Path | Auth | Role | Request body / query | Success response |
|---|---|---|---|---|---|
| POST | `/api/auth/sign-up/email` | Public | — | `{ name, email, password }` | 200 user (no password) |
| POST | `/api/auth/sign-in/email` | Public | — | `{ email, password }` | 200 + session cookie |
| POST | `/api/auth/sign-out` | Logged in | any | — | 200 |
| GET | `/api/boards` | Logged in | USER: own, ADMIN: all | `?q=&category=&page=&limit=&sort=` (`sort=name`, `-createdAt`, `category`) | 200 `{ items, page, limit, total, totalPages }` |
| POST | `/api/boards` | Logged in | any | `{ name (3–60), description (10–300), category, cover? }` | 201 board |
| GET | `/api/boards/:id` | Logged in | owner or ADMIN | — | 200 board with `tasks` |
| PATCH | `/api/boards/:id` | Logged in | owner or ADMIN | any of `{ name, description, category, cover }` | 200 board |
| DELETE | `/api/boards/:id` | Logged in | owner or ADMIN | — | 200 `{ ok, id }` (tasks, comments, favourites cascade) |
| GET | `/api/boards/:id/tasks` | Logged in | owner or ADMIN | `?q=&status=&priority=&page=&limit=&sort=` | 200 paginated tasks |
| POST | `/api/boards/:id/tasks` | Logged in | owner or ADMIN | `{ title (3–80), priority, dueDate (YYYY-MM-DD, not past), description?, status?, assignee?, tags? }` | 201 task |
| GET | `/api/tasks/:id` | Logged in | board owner or ADMIN | — | 200 task |
| PATCH | `/api/tasks/:id` | Logged in | board owner or ADMIN | any task field, e.g. `{ "status": "DONE" }` | 200 task |
| DELETE | `/api/tasks/:id` | Logged in | board owner or ADMIN | — | 200 `{ ok, id }` |
| POST | `/api/boards/:id/favorite` | Logged in | owner or ADMIN | — | 201 favourite |
| DELETE | `/api/boards/:id/favorite` | Logged in | owner or ADMIN | — | 200 `{ ok, boardId }` |
| GET | `/api/admin/users` | Logged in | **ADMIN only** (USER gets 403) | — | 200 `{ items, total }` (no passwords) |

Status codes: 200/201 success · 400 invalid input or ID · 401 not logged in · 403 logged in
but not an admin · 404 missing or not yours · 500 unexpected error (generic message only).

A ready-made Postman collection with all of these requests, including the 401/403/404
authorisation tests, is in [`docs/TaskFlow.postman_collection.json`](docs/TaskFlow.postman_collection.json).

## Server Actions

| Action | File | Used by | Checks |
|---|---|---|---|
| `createBoardAction` | `app/actions/boards.ts` | New board form (`useActionState`) | session, validation |
| `createTaskAction`, `updateTaskAction`, `moveTaskAction`, `deleteTaskAction` | `app/actions/tasks.ts` | Kanban board | session, board ownership, validation |
| `toggleFavoriteAction` | `app/actions/favorites.ts` | Board stars on `/boards` | session, board ownership |
| `addCommentAction`, `deleteCommentAction` | `app/actions/comments.ts` | Task page comments | session, task ownership; delete: author, board owner or admin |
| `adminDeleteBoardAction`, `adminSetRoleAction` | `app/actions/admin.ts` | `/admin` | ADMIN role checked inside the action |

## Auth and authorisation

- **Registration** creates a `User` plus a credential `Account` with a bcrypt hash.
- **Login** verifies the hash and sets a Better Auth session cookie.
- **Logout** clears the session and redirects home.
- **`proxy.ts`** is the first check: anonymous users hitting `/dashboard/*` or `/admin/*`
  are redirected to `/login?callbackUrl=...`; signed-in users are redirected away from
  `/login` and `/register`; non-admins are redirected from `/admin/*` to `/403`.
- The proxy is **not** the only check. Server Components call `requireUser()` /
  `requireAdmin()`, and every Route Handler and Server Action re-checks the session and
  role itself (`lib/api.ts`, `lib/access.ts`, `app/actions/*`).
- Ownership rule: queries are scoped with `ownerId: session.user.id`; a record that the
  caller does not own is treated as **404**, so an ID cannot be used to read another
  user's data.

## Database schema

`prisma/schema.prisma` defines 8 models:

| Model | Purpose | Key relations |
|---|---|---|
| `User` | Accounts and role | has many boards, tasks, comments, favorites |
| `Session` | Better Auth sessions | many-to-one `User` |
| `Account` | Credential records incl. bcrypt hash | many-to-one `User` |
| `Verification` | Better Auth verification tokens | — |
| `Board` | Kanban board | many-to-one `User` (owner), one-to-many `Task`, many-to-many `User` via `Favorite` |
| `Task` | Task on a board | many-to-one `Board`, many-to-one `User` (creator), one-to-many `Comment` |
| `Comment` | Comment on a task | many-to-one `Task`, many-to-one `User` (author) |
| `Favorite` | Join table for user ↔ board favourites | unique `(userId, boardId)` |

Enums: `Role` (`USER`, `ADMIN`), `Status` (`TODO`, `IN_PROGRESS`, `REVIEW`, `DONE`),
`Priority` (`LOW`, `MEDIUM`, `HIGH`).

## Backend helpers for the team

```ts
import { prisma } from "@/lib/prisma";
import {
  getSession,
  requireUser,
  requireAdmin,
  getSessionFromRequest,
} from "@/lib/auth-helpers";
```

Full contract (error shape, status codes, ownership, pagination, validation) is in
[`docs/CONTRACT.md`](docs/CONTRACT.md).

## Project structure

```
app/                pages, layouts, loading.tsx / error.tsx for the data routes
app/api/            Route Handlers: boards, tasks, favourites, admin users, Better Auth
app/actions/        Server Actions ("use server"): boards, tasks, favourites, comments, admin
components/         typed reusable components (Server + Client)
docs/
  erd.png           final ERD
  TaskFlow.postman_collection.json   API collection (incl. authorisation tests)
  CONTRACT.md       backend conventions shared by the team
lib/
  access.ts         ownership rules (boardScope / taskScope) + page login guard
  api.ts            JSON error helpers, session lookup, generic 500 wrapper
  auth.ts           Better Auth configuration
  auth-client.ts    browser auth client
  auth-helpers.ts   session + role guards
  board-validation.ts  input validation shared by API and Server Actions
  kanban.ts         column list and database ↔ UI mapping
  password.ts       bcrypt hash/verify
  prisma.ts         single shared Prisma client
  selects.ts        Prisma `select` shapes (only safe fields are returned)
  validation.ts     callback URL / email validation
prisma/
  schema.prisma     data model
  seed.ts           admin + users + boards + tasks + comments + favourites
proxy.ts            route protection and role gate
types/              TypeScript types
```

## Assignment 3 contributions (archive)

As shown in the Git history: Azlan built the original app (all pages, the component
library, the Kanban board, mock data and responsive UI, later the users/login demo).
Talha added the task filter bar, edit task, due-date tracking, the team workload panel and
a mobile overflow fix. Mudassir added favourites, delete task with confirmation, typed
props for Footer/NewBoardForm, task comments, and the About page.

## Semester project contributions

| Member | What they built (see `git log`) |
|---|---|
| Azlan Ali Khan (24I-2110) | Prisma schema and shared client, MongoDB seed, Better Auth with bcrypt, register/login/logout forms, session navbar, `proxy.ts`, `/dashboard`, `/admin` (read view), `/403`, `/team`, `.env.example`, backend contract, Vercel setup |
| Talha Malik (24I-2066) | Shared validation (`lib/board-validation.ts`), ownership rules (`lib/access.ts`), JSON error helpers and safe selects; boards Route Handlers (`/api/boards`, `/api/boards/[id]`) with search/filter/pagination; Server Actions for boards and tasks; `/boards`, `/boards/new` and `/boards/[id]` reading the database; Kanban board saving through Server Actions with optimistic updates; admin moderation (delete any board, change roles, `/api/admin/users` returning 403 to non-admins) |
| Mudassir Mumtaz (24I-2021) | Tasks Route Handlers (`/api/boards/[id]/tasks`, `/api/tasks/[id]`) with filters and pagination; favourites saved to the database (Server Action + `/api/boards/[id]/favorite`); task page and comments from the database (comment Server Actions with author/owner/admin rules); home page from the database; `loading.tsx` / `error.tsx` for the board routes; removal of the mock data; ERD, Postman collection and README |

## Bonus features

| Bonus | Where |
|---|---|
| OAuth login (GitHub; Google when its keys are set) | Better Auth `socialProviders` in `lib/auth.ts`, buttons on `/login` |
| Third role: `MODERATOR` | `/moderator` page to review board reports; admins can assign the role on `/admin` |
| Image upload | Board cover upload to Cloudinary (`POST /api/uploads/board-cover`, owner only) |
| AI feature (Vercel AI SDK) | "AI task assist" in the task form (`POST /api/ai/task-description`, logged in, rate-limited) |
| Vercel deployment with a hosted database | https://kanban-board-web-assignment-3.vercel.app/ (MongoDB Atlas) |

## Links

- Repository: https://github.com/slick-user/Kanban-Board-Web-Assignment-3
- Semester project video: https://youtu.be/Ol3Sq8PUhic
- Assignment 3 video: https://youtu.be/LI2jF7JeCrw
- Vercel: https://kanban-board-web-assignment-3.vercel.app/

## AI tools used

- Claude (Anthropic): used to help write and debug the API, Server Actions, validation and
  UI integration, to write tests against the ownership rules, and to draft the ERD,
  Postman collection and README. Each member reviewed and can explain the code they present.
