import type { Metadata } from "next";

import EmptyState from "@/components/EmptyState";
import UserCard from "@/components/UserCard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Team",
  description: "Everyone registered on TaskFlow, with their role and task count.",
};

// Reads MongoDB on every request; never prerender at build time (Vercel builds have no DB).
export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      role: true,
      createdAt: true,
      _count: { select: { tasks: true, boards: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Team</h1>
        <p className="mt-1 text-sm text-muted">
          {users.length} {users.length === 1 ? "account" : "accounts"} in the database.
          Task counts show how many tasks each person created.
        </p>
      </div>
      {users.length === 0 ? (
        <EmptyState
          title="No users yet"
          message="Register an account to appear here."
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {users.map((user) => (
            <UserCard
              key={user.id}
              user={{
                id: user.id,
                name: user.name,
                role: user.role,
                createdAt: user.createdAt.toISOString(),
              }}
              taskCount={user._count.tasks}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
