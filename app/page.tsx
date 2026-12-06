import type { Metadata } from "next";
import BoardCard from "@/components/BoardCard";
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import StatCard from "@/components/StatCard";
import { boardScope } from "@/lib/access";
import { getSession } from "@/lib/auth-helpers";
import { STATUSES, toUiBoard } from "@/lib/kanban";
import { prisma } from "@/lib/prisma";
import type { Priority, Status } from "@/types";

export const metadata: Metadata = {
  title: "Home",
  description: "Plan work on Kanban boards. See your boards, task counts and progress at a glance.",
};

export const dynamic = "force-dynamic";

// A fixed example for the hero picture (decoration, not real data)
const PREVIEW: { status: Status; title: string; priority: Priority }[] = [
  { status: "todo", title: "Build sign-up form", priority: "high" },
  { status: "in-progress", title: "Design new home page", priority: "high" },
  { status: "review", title: "Compress hero images", priority: "low" },
  { status: "done", title: "Audit current navigation", priority: "medium" },
];

/** Public page. Totals are site-wide counts; the board list is only the visitor's own boards. */
export default async function HomePage() {
  const session = await getSession();
  const caller = session ? { id: session.user.id, isAdmin: session.user.role === "ADMIN" } : null;

  const [boardCount, taskCount, doneCount, myBoards] = await Promise.all([
    prisma.board.count(),
    prisma.task.count(),
    prisma.task.count({ where: { status: "DONE" } }),
    caller
      ? prisma.board.findMany({
          where: boardScope(caller),
          orderBy: { createdAt: "desc" },
          take: 3,
          select: { id: true, name: true, description: true, category: true, cover: true, createdAt: true, _count: { select: { tasks: true } } },
        })
      : Promise.resolve([]),
  ]);
  const percentDone = taskCount === 0 ? 0 : Math.round((doneCount / taskCount) * 100);

  return (
    <div className="space-y-10 sm:space-y-14">
      <section className="grid items-center gap-8 lg:grid-cols-2 lg:gap-10">
        <div>
          <h1 className="text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">Move work from to do to done.</h1>
          <p className="mt-4 max-w-lg text-base sm:text-lg text-muted">
            TaskFlow gives each project its own board with four columns. Add a task, push it right as it progresses, and watch the progress bar fill.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {session ? (
              <>
                <Button href="/boards">Open your boards</Button>
                <Button href="/boards/new" variant="secondary">Create a board</Button>
              </>
            ) : (
              <>
                <Button href="/register">Create an account</Button>
                <Button href="/login" variant="secondary">Log in</Button>
              </>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-line bg-white p-3 sm:gap-3 sm:p-4" aria-label="Board preview">
          {STATUSES.map((s) => (
            <div key={s.key} className="rounded-lg bg-paper p-2">
              <p className="mb-2 text-xs font-semibold">{s.label}</p>
              {PREVIEW.filter((t) => t.status === s.key).map((t) => (
                <div key={t.title} className="mb-2 rounded border border-line bg-white p-2 text-xs">
                  <p className="font-medium">{t.title}</p>
                  <div className="mt-1"><Badge label={t.priority} tone={t.priority} /></div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-3" aria-label="Statistics">
        <StatCard label="Boards on TaskFlow" value={boardCount} />
        <StatCard label="Tasks tracked" value={taskCount} />
        <StatCard label="Tasks done" value={`${percentDone}%`} />
      </section>

      {session && (
        <section>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-bold">Your latest boards</h2>
            <Button href="/boards" variant="ghost">See all boards</Button>
          </div>
          {myBoards.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line p-6 text-sm text-muted">
              You have no boards yet. <a href="/boards/new" className="font-medium text-brand hover:underline">Create your first board</a>.
            </p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {myBoards.map((b) => (
                <BoardCard key={b.id} board={toUiBoard(b)} taskCount={b._count.tasks} compact />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
