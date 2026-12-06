"use server";

import { revalidatePath } from "next/cache";
import { ReportStatus } from "@prisma/client";

import { getSession, hasRole, requireModerator, requireUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { cleanText, isObjectId } from "@/lib/validation";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

export async function reportBoardAction(input: { boardId: string; reason: string }): Promise<ActionResult> {
  const session = await requireUser();
  const boardId = input.boardId;
  const reason = cleanText(input.reason, 500);
  if (!isObjectId(boardId)) return { ok: false, error: "Invalid board id." };
  if (!reason || reason.length < 10) return { ok: false, error: "Please give a reason (at least 10 characters)." };

  const board = await prisma.board.findUnique({ where: { id: boardId }, select: { id: true } });
  if (!board) return { ok: false, error: "Board not found." };

  const existing = await prisma.report.findFirst({
    where: { boardId, reporterId: session.user.id, status: ReportStatus.OPEN },
    select: { id: true },
  });
  if (existing) return { ok: false, error: "You already reported this board. A moderator will review it." };

  await prisma.report.create({
    data: { boardId, reporterId: session.user.id, reason, status: ReportStatus.OPEN },
  });

  revalidatePath("/moderator");
  return { ok: true, message: "Report submitted. A moderator will review it." };
}

export async function resolveReportAction(input: {
  reportId: string;
  status: "REVIEWED" | "DISMISSED";
  notes?: string;
}): Promise<ActionResult> {
  const session = await requireModerator();
  if (!isObjectId(input.reportId)) return { ok: false, error: "Invalid report id." };
  if (input.status !== "REVIEWED" && input.status !== "DISMISSED") {
    return { ok: false, error: "Invalid status." };
  }
  const notes = cleanText(input.notes, 500) ?? undefined;

  const report = await prisma.report.findUnique({ where: { id: input.reportId }, select: { id: true } });
  if (!report) return { ok: false, error: "Report not found." };

  await prisma.report.update({
    where: { id: input.reportId },
    data: {
      status: input.status === "REVIEWED" ? ReportStatus.REVIEWED : ReportStatus.DISMISSED,
      notes,
      resolvedById: session.user.id,
      resolvedAt: new Date(),
    },
  });

  revalidatePath("/moderator");
  revalidatePath("/admin");
  return { ok: true, message: `Report ${input.status.toLowerCase()}.` };
}

export async function adminDeleteBoardAction(boardId: string): Promise<ActionResult> {
  const session = await getSession();
  if (!session || !hasRole(session.user, ["ADMIN"])) {
    return { ok: false, error: "Forbidden." };
  }
  if (!isObjectId(boardId)) return { ok: false, error: "Invalid board id." };
  const board = await prisma.board.findUnique({ where: { id: boardId }, select: { id: true } });
  if (!board) return { ok: false, error: "Board not found." };
  await prisma.board.delete({ where: { id: boardId } });
  revalidatePath("/admin");
  revalidatePath("/moderator");
  revalidatePath("/boards");
  return { ok: true, message: "Board deleted." };
}
