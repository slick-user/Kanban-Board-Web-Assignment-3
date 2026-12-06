import type { Metadata } from "next";
import BoardsExplorer from "@/components/BoardsExplorer";
import Button from "@/components/Button";
import { boardScope, requireCallerFor } from "@/lib/access";
import { DEFAULT_CATEGORIES, toUiBoard } from "@/lib/kanban";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Boards",
  description: "Your boards. Search by name, filter by category and sort the list.",
};

// Reads the database on every request (and never at build time)
export const dynamic = "force-dynamic";

/** Server Component: reads the boards straight from MongoDB through Prisma. */
export default async function BoardsPage() {
  const caller = await requireCallerFor("/boards");

  const boards = await prisma.board.findMany({
    where: boardScope(caller),
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      description: true,
      category: true,
      cover: true,
      createdAt: true,
      _count: { select: { tasks: true } },
    },
  });

  // This user's stars (the Favorite join collection)
  const favourites = await prisma.favorite.findMany({ where: { userId: caller.id }, select: { boardId: true } });

  const withCounts = boards.map((b) => ({ ...toUiBoard(b), taskCount: b._count.tasks }));
  const categories = [...new Set([...DEFAULT_CATEGORIES, ...boards.map((b) => b.category)])].sort();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">{caller.isAdmin ? "All boards" : "Your boards"}</h1>
          {caller.isAdmin && <p className="mt-1 text-sm text-muted">As an admin you can see every user&apos;s boards.</p>}
        </div>
        <Button href="/boards/new">New board</Button>
      </div>
      <BoardsExplorer boards={withCounts} categories={categories} initialFavouriteIds={favourites.map((f) => f.boardId)} />
    </div>
  );
}
