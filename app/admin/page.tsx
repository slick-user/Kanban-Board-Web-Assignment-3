import type { Metadata } from "next";
import { Role } from "@prisma/client";

import AdminBoardActions from "@/components/AdminBoardActions";
import RoleSelect from "@/components/RoleSelect";
import StatCard from "@/components/StatCard";
import { requireAdmin } from "@/lib/auth-helpers";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Admin",
  description: "Admin-only view of TaskFlow users, boards and tasks.",
};

export default async function AdminPage() {
  const session = await requireAdmin();

  const [users, boardCount, taskCount, commentCount, boards] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        _count: { select: { boards: true, tasks: true, comments: true } },
      },
    }),
    prisma.board.count(),
    prisma.task.count(),
    prisma.comment.count(),
    prisma.board.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        name: true,
        category: true,
        createdAt: true,
        owner: { select: { name: true } },
        _count: { select: { tasks: true } },
      },
    }),
  ]);

  const adminCount = users.filter((user) => user.role === Role.ADMIN).length;

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-medium text-brand">Admin only</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Administration</h1>
        <p className="mt-1 text-sm text-muted">
          Every user, board and task in one place. Password hashes live on the auth
          account records and are never shown here.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Site statistics">
        <StatCard label="Users" value={users.length} />
        <StatCard label="Admins" value={adminCount} />
        <StatCard label="Boards" value={boardCount} />
        <StatCard label="Tasks" value={taskCount} />
      </section>

      <section className="rounded-xl border border-line bg-white p-5">
        <h2 className="text-lg font-bold">Users</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Email</th>
                <th className="py-2 pr-3">Role</th>
                <th className="py-2 pr-3">Boards</th>
                <th className="py-2 pr-3">Tasks</th>
                <th className="py-2">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.map((user) => (
                <tr key={user.id}>
                  <td className="py-3 pr-3 font-medium">{user.name}</td>
                  <td className="py-3 pr-3 text-muted">{user.email}</td>
                  <td className="py-3 pr-3">
                    <RoleSelect
                      userId={user.id}
                      userName={user.name}
                      role={user.role}
                      disabled={user.id === session.user.id}
                    />
                  </td>
                  <td className="py-3 pr-3">{user._count.boards}</td>
                  <td className="py-3 pr-3">{user._count.tasks}</td>
                  <td className="py-3 text-muted">{formatDate(user.createdAt.toISOString())}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-line bg-white p-5">
        <h2 className="text-lg font-bold">All boards</h2>
        <p className="mt-1 text-xs text-muted">Moderation: an admin can delete any user&apos;s board.</p>
        <ul className="mt-3 divide-y divide-line">
          {boards.map((board) => (
            <li key={board.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div>
                <p className="font-medium">{board.name}</p>
                <p className="text-xs text-muted">
                  {board.category} · owner {board.owner.name} ·{" "}
                  {board._count.tasks} {board._count.tasks === 1 ? "task" : "tasks"}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-muted">
                  {formatDate(board.createdAt.toISOString())}
                </span>
                <AdminBoardActions boardId={board.id} boardName={board.name} ownerName={board.owner.name} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-xs text-muted">
        {taskCount} tasks and {commentCount} comments are stored in MongoDB.
      </p>
    </div>
  );
}
