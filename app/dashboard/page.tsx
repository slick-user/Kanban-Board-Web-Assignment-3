import type { Metadata } from "next";
import Link from "next/link";
import { Status } from "@prisma/client";

import Badge from "@/components/Badge";
import Button from "@/components/Button";
import StatCard from "@/components/StatCard";
import { requireUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your TaskFlow boards, tasks and favourites at a glance.",
};

export default async function DashboardPage() {
  const session = await requireUser();
  const role = session.user.role ?? "USER";
  const isAdmin = role === "ADMIN";
  const isModerator = role === "MODERATOR" || isAdmin;

  const boardWhere = isAdmin ? {} : { ownerId: session.user.id };
  const taskWhere = isAdmin ? {} : { board: { ownerId: session.user.id } };

  const [boardCount, taskCount, doneCount, favoriteCount, openReports, recentBoards] =
    await Promise.all([
      prisma.board.count({ where: boardWhere }),
      prisma.task.count({ where: taskWhere }),
      prisma.task.count({ where: { ...taskWhere, status: Status.DONE } }),
      prisma.favorite.count({ where: { userId: session.user.id } }),
      isModerator ? prisma.report.count({ where: { status: "OPEN" } }) : Promise.resolve(0),
      prisma.board.findMany({
        where: boardWhere,
        orderBy: { createdAt: "desc" },
        take: 3,
        select: { id: true, name: true, category: true, _count: { select: { tasks: true } } },
      }),
    ]);

  const completion = taskCount === 0 ? 0 : Math.round((doneCount / taskCount) * 100);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-brand">{isAdmin ? "Admin dashboard" : isModerator ? "Moderator dashboard" : "Your dashboard"}</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Welcome back, {session.user.name}</h1>
          <p className="mt-1 text-sm text-muted">
            Signed in as {session.user.email}{" "}
            <Badge label={role} tone={isAdmin ? "high" : isModerator ? "medium" : "brand"} />
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button href="/boards">Browse boards</Button>
          {isModerator && <Button href="/moderator" variant="secondary">Moderation</Button>}
          {isAdmin && <Button href="/admin" variant="secondary">Admin area</Button>}
        </div>
      </header>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-5" aria-label="Your statistics">
        <StatCard label={isAdmin ? "Boards (all users)" : "Your boards"} value={boardCount} />
        <StatCard label={isAdmin ? "Tasks (all users)" : "Your tasks"} value={taskCount} />
        <StatCard label="Task completion" value={`${completion}%`} />
        <StatCard label="Favourites" value={favoriteCount} />
        {isModerator ? <StatCard label="Open reports" value={openReports} /> : <StatCard label="Role" value={role} />}
      </section>

      <section className="rounded-xl border border-line bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Recent boards</h2>
          <Link href="/boards" className="text-sm font-medium text-brand hover:underline">See all</Link>
        </div>
        {recentBoards.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            No boards yet. Create one from the <Link href="/boards/new" className="font-medium text-brand hover:underline">new board page</Link>.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {recentBoards.map((board) => (
              <li key={board.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <Link href={`/boards/${board.id}`} className="font-semibold hover:text-brand">{board.name}</Link>
                  <p className="text-xs text-muted">{board.category} · {board._count.tasks} {board._count.tasks === 1 ? "task" : "tasks"}</p>
                </div>
                <Badge label={`${board._count.tasks} tasks`} tone="neutral" />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
