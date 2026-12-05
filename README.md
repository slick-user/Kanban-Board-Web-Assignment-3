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

**Current status:** the database schema, seed, auth, `proxy.ts`, dashboard, admin area
and team page are backed by MongoDB. The board/task UI still reads the Assignment 3 mock
data and is being migrated to the database by Talha and Mudassir.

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
bun install

cp .env.example .env    # then fill in the values
bun run db:push         # create collections and indexes
bun run db:seed         # admin, two users, 6 boards, 20 tasks, comments, favourites
bun run dev             # http://localhost:3000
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

Passwords are stored as bcrypt hashes (`$2b$12$...`) in `Account.password`, never in
`User` and never returned by the API. New registrations always get the `USER` role;
`role` cannot be set through sign-up.

## Routes

| Route | Access | Shows |
|---|---|---|
| `/` | Public | Hero, stats and featured boards |
| `/boards` | Public | All boards with search, category filter, sort and favourites |
| `/boards/new` | Public | Create-board form |
| `/boards/[id]` | Public | Kanban board: drag cards, filter, add/edit/delete tasks (dynamic) |
| `/boards/[id]/tasks/[taskId]` | Public | Task detail (dynamic) |
| `/about` | Public | About the app and team |
| `/team` | Public | Registered users with role and task counts (Database) |
| `/login` | Public | Email/password login with `callbackUrl` support |
| `/register` | Public | Name/email/password registration |
| `/dashboard` | Signed in | Personal or admin statistics and recent boards (Database) |
| `/admin` | `ADMIN` only | All users, boards and tasks (Database) |
| `/403` | — | Friendly "no access" page |
| unknown URL / ID | — | `not-found.tsx` (404) |

## Auth and authorisation

- **Registration** creates a `User` plus a credential `Account` with a bcrypt hash.
- **Login** verifies the hash and sets a Better Auth session cookie.
- **Logout** clears the session and redirects home.
- **`proxy.ts`** is the first check: anonymous users hitting `/dashboard/*` or `/admin/*`
  are redirected to `/login?callbackUrl=...`; signed-in users are redirected away from
  `/login` and `/register`; non-admins are redirected from `/admin/*` to `/403`.
- The proxy is **not** the only check. Server Components call `requireUser()` /
  `requireAdmin()`, and every future route handler and Server Action must re-check the
  session and role itself.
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
app/                routes, layouts, loading.tsx / error.tsx for data routes
app/api/auth/       Better Auth catch-all route handler
components/         typed reusable components (Server + Client)
data/               Assignment 3 mock data still used by the board UI
docs/               handoff contract
lib/
  auth.ts           Better Auth configuration
  auth-client.ts    browser auth client
  auth-helpers.ts   session + role guards
  password.ts       bcrypt hash/verify
  prisma.ts         single shared Prisma client
  validation.ts     callback URL / email validation
prisma/
  schema.prisma     data model
  seed.ts           admin + users + boards + tasks + comments + favourites
proxy.ts            route protection and role gate
types/              TypeScript types
```

## Assignment 3 contributions (archive)

The Assignment 3 frontend work was split **12 / 12 / 12**.

| Member | Tasks (12 each) | Features |
|---|---|---|
| Azlan Ali Khan (24I-2110) | Pages: `/`, `/boards`, `/about`, `app/layout.tsx`. Components: `KanbanBoard`, `Column`, `BoardTaskCard`, `ContextMenu`, `Navbar`, `Badge`, `Avatar`, `Button`. | app scaffolding; responsive UI; mobile tap-target improvements; shared layout + nav; mock data + TypeScript types |
| Talha Malik (24I-2066) | Pages: `/boards/new`, `/boards/[id]`, `/login`, `app/not-found.tsx`. Components: `AddTaskForm`, `NewBoardForm`, `LoginForm`, `TaskFilterBar`, `SearchFilterBar`, `Modal`, `EmptyState`, `UserList`. | controlled validated forms + error messages; search/filter/sort; edit task; fake login + create-user; 404; 375 px overflow fix |
| Mudassir Mumtaz (24I-2021) | Pages: `/boards/[id]/tasks/[taskId]`, `/team`, `app/boards/[id]/loading.tsx`. Components: `Footer`, `FavouriteButton`, `TaskCard`, `StatCard`, `BoardCard`, `BoardsExplorer`, `Toast`, `UserCard`, `UserProvider`. | favourites + filter; delete + confirmation; typed props; About + README; loading skeleton; team listing |

## Semester project contributions

| Member | Backend scope |
|---|---|
| Azlan Ali Khan | Prisma schema, shared client, seed, Better Auth, bcrypt, `proxy.ts`, env/security, dashboard + admin foundation |
| Talha Malik | Boards/tasks API route handlers, Server Actions, ownership checks, input validation |
| Mudassir Mumtaz | Admin/dashboard data features, DB-backed board/task UI integration, `loading.tsx` / `error.tsx`, hardening, ERD, Postman collection, README, Vercel |

## Links

- Repository: https://github.com/slick-user/Kanban-Board-Web-Assignment-3
- Assignment 3 video: https://youtu.be/LI2jF7JeCrw
- Vercel: https://kanban-board-web-assignment-3.vercel.app/

## AI tools used

- Claude (Anthropic): used to help write and debug features and to check the production
  build. Each member reviewed and can explain the code they present.
