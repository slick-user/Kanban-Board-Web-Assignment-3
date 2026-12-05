"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminDeleteBoardAction } from "@/app/actions/admin";
import Button from "./Button";
import Modal from "./Modal";

interface AdminBoardActionsProps {
  boardId: string;
  boardName: string;
  ownerName: string;
}

/** Client Component: needs state for the confirm dialog and a click handler. */
export default function AdminBoardActions({ boardId, boardName, ownerName }: AdminBoardActionsProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    setBusy(true);
    setError("");
    const result = await adminDeleteBoardAction(boardId);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setOpen(false);
    router.refresh();
  };

  return (
    <>
      <Button variant="ghost" className="text-rose-700" onClick={() => setOpen(true)} aria-label={`Delete board ${boardName}`}>
        Delete
      </Button>
      <Modal open={open} title="Delete this board?" onClose={() => setOpen(false)}>
        <p className="text-sm text-muted">
          &ldquo;{boardName}&rdquo; belongs to {ownerName}. Its tasks, comments and favourites will be deleted too. This cannot be undone.
        </p>
        {error && <p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="danger" onClick={confirm} disabled={busy}>{busy ? "Deleting…" : "Delete board"}</Button>
        </div>
      </Modal>
    </>
  );
}
