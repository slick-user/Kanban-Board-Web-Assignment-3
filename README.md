# TaskFlow: Kanban Task Board

**CS4032 Web Programming, Assignment 3 (Fall 2026)**

- **Group number:** 43
- **Topic:** 40. Kanban task board (Productivity)

| Member     | Roll number  |
|------------|--------------|
| Azlan Ali Khan  | 24I-2110 |
| Talha Malik     | 24I-2066 |
| Mudassir Mumtaz | 24I-2021 |

## Description

TaskFlow is a frontend-only Kanban app. Users browse boards, open a board with four columns (To do, In progress, In review, Done), add, edit and delete tasks through validated forms, filter a board by priority or assignee, star favourite boards, and move tasks between columns. All data is mock data and all actions only change React state.

## How to run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
```

Requires Node.js 20.9 or newer.

## Routes

| Route | Shows |
|---|---|
| `/` | Hero, stats and featured boards |
| `/boards` | All boards with search, category filter, sort and favourites |
| `/boards/new` | Create-board form with validation and a confirmation |
| `/boards/[id]` | Kanban board: drag cards between columns, filter by search, priority and assignee, add, edit and delete tasks, right-click menu (dynamic) |
| `/boards/[id]/tasks/[taskId]` | Task detail (dynamic) |
| `/about` | About the app and team |
| `/login` | Fake login + create-user form (name + optional role; controlled, validated, confirmation; React state, no persistence) |
| `/team` | Team listing: seed users + any created this session, avatar, role, task count |
| any unknown URL or ID | `not-found.tsx` (404) |

## Project structure

```
app/            routes, layout.tsx, not-found.tsx, loading.tsx
components/     reusable typed components
data/           mock boards (6), tasks (20) and users (5 seed)
types/          TypeScript types (Board, Task, Status, Priority)
lib/            small helpers (date formatting)
public/         local SVG images used with next/image
```

## Server vs Client Components

Client Components (`'use client'`) and why:

- `KanbanBoard`, `Column`, `BoardTaskCard`: task state, drag and drop, expandable cards, priority editing, right-click menu.
- `ContextMenu`: outside-click, Escape and arrow-key handling.
- `AddTaskForm`, `NewBoardForm`: controlled inputs, validation, submit handlers. `AddTaskForm` is reused for both adding and editing via the `initialTask` prop.
- `TaskFilterBar`: search and filter inputs for the board.
- `FavouriteButton`: star toggle; kept separate so `BoardCard` can stay a Server Component on the home page.
- `BoardsExplorer`, `SearchFilterBar`: search, filter and sort state.
- `Navbar`: mobile menu state and `usePathname` for the active link.
- `Modal`, `Toast`: keyboard listener and timer effects.
- `UserProvider`: context holding `users` + `currentUser` (fake login + create-user, React state, no persistence); `useUsers()`.
- `LoginForm`: controlled + validated login / create-user form with confirmation.
- `UserList`: reads `useUsers()` to render the team page.

All pages are Server Components that read the mock data and pass it down as props.

## Contributions

Tasks are split **equally** across the three members: **12 tasks each, 12 / 12 / 12**.

Counts: **8 routes** (incl. `/login` + `/team`) + **3 app files** + **25 reusable components** = 36 items total; **routes split 4/4/3 + shared app files**, **components split 8/8/9** (extra `UserProvider`), evened out so each member has **12**; shared items listed separately.

> **Honesty note:** this table reflects your statement that work was shared equally across the group. It is **not** independently verifiable from `git log`, which shows unequal per-commit counts and unequal page ownership; per-commit attribution remains in the repository history. Specific feature credits are listed in *Features*.

| Member | Tasks (12 each) | Features |
|---|---|---|
| Azlan Ali Khan (24I-2110) | Pages: `/`, `/boards`, `/about`, `app/layout.tsx`. Components: `KanbanBoard`, `Column`, `BoardTaskCard`, `ContextMenu`, `Navbar`, `Badge`, `Avatar`, `Button`. | app scaffolding; responsive UI; mobile tap-target improvements; shared layout + nav; mock data + TypeScript types |
| Talha Malik (24I-2066) | Pages: `/boards/new`, `/boards/[id]`, `/login`, `app/not-found.tsx`. Components: `AddTaskForm`, `NewBoardForm`, `LoginForm`, `TaskFilterBar`, `SearchFilterBar`, `Modal`, `EmptyState`, `UserList`. | controlled validated forms + error messages; search/filter/sort; edit task (`initialTask`); fake login + create-user; 404; 375 px overflow fix; Vercel deployment |
| Mudassir Mumtaz (24I-2021) | Pages: `/boards/[id]/tasks/[taskId]`, `/team`, `app/boards/[id]/loading.tsx`. Components: `Footer`, `FavouriteButton`, `TaskCard`, `StatCard`, `BoardCard`, `BoardsExplorer`, `Toast`, `UserCard`, `UserProvider`. | favourites + filter; delete + confirmation + `danger`; typed props; About + README; loading skeleton; team listing; user context + fake auth |

Shared equally (all members): mock data (`data/` incl. `users`), TypeScript types (`types/`, incl. `User`), Tailwind theme, testing.

## Links

- Repository: https://github.com/slick-user/Kanban-Board-Web-Assignment-3
- Video: <paste Google Drive or YouTube link, if not uploaded to the portal>
- Vercel (bonus): https://kanban-board-web-assignment-3.vercel.app/

## AI tools used

- Claude (Anthropic): used to help write and debug features and to check the production build. Each member reviewed and can explain the code they present.
