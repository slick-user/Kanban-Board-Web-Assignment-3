import type { Metadata } from "next";
import { ReportStatus } from "@prisma/client";

import { requireModerator } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/format";
import Badge from "@/components/Badge";
import StatCard from "@/components/StatCard";
import ReportActions from "@/components/ReportActions";

export const metadata: Metadata = {
  title: "Moderator",
  description: "Review reported boards and inappropriate content.",
};

export default async function ModeratorPage() {
  const session = await requireModerator();
  const isAdmin = session.user.role === "ADMIN";

  const [openCount, reviewedCount, dismissedCount, reports] = await Promise.all([
    prisma.report.count({ where: { status: ReportStatus.OPEN } }),
    prisma.report.count({ where: { status: ReportStatus.REVIEWED } }),
    prisma.report.count({ where: { status: ReportStatus.DISMISSED } }),
    prisma.report.findMany({
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 50,
      include: {
        board: { select: { id: true, name: true, category: true, owner: { select: { name: true, email: true } } } },
        reporter: { select: { name: true, email: true } },
        resolvedBy: { select: { name: true } },
      },
    }),
  ]);

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-medium text-brand">Moderator area</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Content moderation</h1>
        <p className="mt-1 text-sm text-muted">
          Review reported boards and inappropriate content. Moderators cannot change user roles or access admin-only settings.
          {isAdmin ? " You are viewing this as an admin." : ""}
        </p>
      </header>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Report statistics">
        <StatCard label="Open reports" value={openCount} />
        <StatCard label="Reviewed" value={reviewedCount} />
        <StatCard label="Dismissed" value={dismissedCount} />
        <StatCard label="Total shown" value={reports.length} />
      </section>

      <section className="rounded-xl border border-line bg-white p-5">
        <h2 className="text-lg font-bold">Reports</h2>
        {reports.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No reports yet.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {reports.map((report) => (
              <li key={report.id} className="rounded-lg border border-line p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{report.board.name}</p>
                      <Badge
                        label={report.status}
                        tone={report.status === "OPEN" ? "high" : report.status === "REVIEWED" ? "medium" : "neutral"}
                      />
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {report.board.category} · owner {report.board.owner.name} ({report.board.owner.email})
                    </p>
                    <p className="mt-2 text-sm">{report.reason}</p>
                    <p className="mt-2 text-xs text-muted">
                      Reported by {report.reporter.name} on {formatDate(report.createdAt.toISOString())}
                      {report.resolvedBy ? ` · resolved by ${report.resolvedBy.name}` : ""}
                    </p>
                    {report.notes ? <p className="mt-1 text-xs text-muted">Note: {report.notes}</p> : null}
                  </div>
                  <ReportActions reportId={report.id} status={report.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
