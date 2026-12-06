"use client";

import { useState } from "react";

import { reportBoardAction } from "@/app/actions/moderation";
import Button from "@/components/Button";

export default function ReportBoardForm({ boardId }: { boardId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setPending(true);
    setError(null);
    setMessage(null);
    const result = await reportBoardAction({ boardId, reason });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setMessage(result.message ?? "Reported.");
    setReason("");
    setOpen(false);
  };

  return (
    <div className="rounded-xl border border-line bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium">Report this board</p>
          <p className="text-xs text-muted">Flag inappropriate or suspicious content for moderators.</p>
        </div>
        <Button type="button" variant="ghost" onClick={() => setOpen((v) => !v)}>
          {open ? "Cancel" : "Report"}
        </Button>
      </div>
      {open && (
        <div className="mt-3 space-y-2">
          <label htmlFor={`report-${boardId}`} className="text-sm font-medium">Reason</label>
          <textarea
            id={`report-${boardId}`}
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-lg border border-line px-3 py-2 text-sm"
            placeholder="Describe the issue (at least 10 characters)"
          />
          <div className="flex justify-end">
            <Button type="button" disabled={pending} onClick={() => void submit()}>
              {pending ? "Sending…" : "Submit report"}
            </Button>
          </div>
        </div>
      )}
      {message && <p className="mt-2 text-xs text-emerald-700">{message}</p>}
      {error && <p className="mt-2 text-xs text-rose-700" role="alert">{error}</p>}
    </div>
  );
}
