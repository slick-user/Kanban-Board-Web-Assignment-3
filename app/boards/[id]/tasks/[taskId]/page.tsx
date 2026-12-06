import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Avatar from "@/components/Avatar";
import Badge from "@/components/Badge";
import TaskCard from "@/components/TaskCard";
import TaskComments from "@/components/TaskComments";
import { requireCallerFor, taskScope } from "@/lib/access";
import { getSession } from "@/lib/auth-helpers";
import { isObjectId } from "@/lib/board-validation";
import { STATUS_LABEL, toISODate, toUiTask } from "@/lib/kanban";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

interface PageProps {
  params: Promise<{ id: string; taskId: string }>;
}

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id, taskId } = await params;
  const session = await getSession();
  if (!session || !isObjectId(id) || !isObjectId(taskId)) return { title: "Task" };
  const caller = { id: session.user.id, isAdmin: session.user.role === "ADMIN" };
  const task = await prisma.task.findFirst({
    where: { id: taskId, boardId: id, ...taskScope(caller) },
    select: { title: true, description: true },
  });
  if (!task) return { title: "Task not found" };
  return { title: task.title, description: task.description || `Task on TaskFlow` };
}

/** Server Component: one task, its comments and a few other tasks, all from MongoDB. */
export default async function TaskDetailPage({ params }: PageProps) {
  const { id, taskId } = await params;
  const caller = await requireCallerFor(`/boards/${id}/tasks/${taskId}`);
  if (!isObjectId(id) || !isObjectId(taskId)) notFound();

  // Ownership is part of the query: someone else's task is a 404, even with the right IDs
  const row = await prisma.task.findFirst({
    where: { id: taskId, boardId: id, ...taskScope(caller) },
    include: {
      board: { select: { id: true, name: true, ownerId: true } },
      comments: {
        orderBy: { createdAt: "asc" },
        select: { id: true, content: true, createdAt: true, authorId: true, author: { select: { name: true } } },
      },
    },
  });
  if (!row) notFound();

  const task = toUiTask(row);
  const others = await prisma.task.findMany({
    where: { boardId: id, id: { not: taskId } },
    orderBy: { createdAt: "asc" },
    take: 3,
  });

  // Same rule the delete action enforces: author, board owner or admin
  const comments = row.comments.map((c) => ({
    id: c.id,
    taskId,
    author: c.author.name,
    text: c.content,
    createdAt: toISODate(c.createdAt),
    canDelete: caller.isAdmin || c.authorId === caller.id || row.board.ownerId === caller.id,
  }));

  return (
    <div className="space-y-8">
      <nav className="break-words text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/boards" className="hover:text-brand">Boards</Link> / {" "}
        <Link href={`/boards/${row.board.id}`} className="hover:text-brand">{row.board.name}</Link> / {task.title}
      </nav>

      <div className="max-w-2xl rounded-xl border border-line bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge label={STATUS_LABEL[task.status]} tone="brand" />
          <Badge label={`${task.priority} priority`} tone={task.priority} />
        </div>
        <h1 className="mt-3 break-words text-2xl font-bold sm:text-3xl">{task.title}</h1>
        {task.description && <p className="mt-3 text-muted">{task.description}</p>}
        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">Assignee</dt>
            <dd className="mt-1 flex items-center gap-2 font-medium"><Avatar name={task.assignee} size="md" />{task.assignee}</dd>
          </div>
          <div>
            <dt className="text-muted">Due date</dt>
            <dd className="mt-1 font-medium">{formatDate(task.dueDate)}</dd>
          </div>
        </dl>
        {task.tags.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-1">
            {task.tags.map((tag) => (
              <Badge key={tag} label={tag} />
            ))}
          </div>
        )}
      </div>

      <TaskComments taskId={task.id} initialComments={comments} authorName={caller.name} />

      {others.length > 0 && (
        <section>
          <h2 className="mb-3 text-xl font-bold">Other tasks on this board</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((t) => (
              <TaskCard key={t.id} task={toUiTask(t)} href={`/boards/${t.boardId}/tasks/${t.id}`} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
