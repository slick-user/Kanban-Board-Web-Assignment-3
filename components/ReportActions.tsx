"use client";

import { useState, useTransition } from "react";

import { resolveReportAction } from "@/app/actions/moderation";
import Button from "@/components/Button";

export default function ReportActions({
  reportId,
  status,
}: {
  reportId: string;
  status: "OPEN" | "REVIEWED" | "DISMISSED";
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = (next: "REVIEWED" | "DISMISSED") => {
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await resolveReportAction({ reportId, status: next });
      if (!result.ok) setError(result.error);
      else setMessage(result.message ?? "Updated.");
    });
  };

  if (status !== "OPEN") {
    return <p className="text-xs text-muted">{message ?? "No action needed."}</p>;
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" disabled={pending} onClick={() => run("REVIEWED")}>
          Mark reviewed
        </Button>
        <Button type="button" variant="ghost" disabled={pending} onClick={() => run("DISMISSED")}>
          Dismiss
        </Button>
      </div>
      {message && <p className="text-xs text-emerald-700">{message}</p>}
      {error && <p className="text-xs text-rose-700">{error}</p>}
    </div>
  );
}
