import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BoardCoverUpload from "@/components/BoardCoverUpload";
import KanbanBoard from "@/components/KanbanBoard";
import ReportBoardForm from "@/components/ReportBoardForm";
import { boardScope, requireCallerFor } from "@/lib/access";
import { getSession } from "@/lib/auth-helpers";
import { isObjectId } from "@/lib/board-validation";
import { toUiBoard, toUiTask } from "@/lib/kanban";
import { prisma } from "@/lib/prisma";

interface PageProps {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const session = await getSession();
  if (!session || !isObjectId(id)) return { title: "Board" };
  const caller = { id: session.user.id, isAdmin: session.user.role === "ADMIN" };
  const board = await prisma.board.findFirst({
    where: { id, ...boardScope(caller) },
    select: { name: true, description: true },
  });
  if (!board) return { title: "Board not found" };
  return { title: board.name, description: board.description };
}

/** Server Component: loads one board and its tasks, but only if the caller owns it (or is admin). */
export default async function BoardPage({ params }: PageProps) {
  const { id } = await params;
  const caller = await requireCallerFor(`/boards/${id}`);

  // A malformed id or someone else's board both end in the 404 page
  if (!isObjectId(id)) notFound();
  const board = await prisma.board.findFirst({
    where: { id, ...boardScope(caller) },
    include: { tasks: { orderBy: { createdAt: "asc" } } },
  });
  if (!board) notFound();

  // Names offered in the assignee dropdown: registered users plus any names already used
  const users = await prisma.user.findMany({ select: { name: true }, orderBy: { name: "asc" } });
  const assignees = [...new Set([...users.map((u) => u.name), ...board.tasks.flatMap((t) => (t.assignee ? [t.assignee] : []))])].sort();

  const canEdit = caller.id === board.ownerId || caller.isAdmin;
  const canReport = caller.id !== board.ownerId;
  const uiBoard = { ...toUiBoard(board), cover: board.cover };

  return (
    <div className="space-y-6">
      {canEdit && <BoardCoverUpload boardId={board.id} />}
      {canReport && <ReportBoardForm boardId={board.id} />}
      <KanbanBoard board={uiBoard} initialTasks={board.tasks.map(toUiTask)} assignees={assignees} />
    </div>
  );
}
