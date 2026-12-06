"use client";

import { useState, type FormEvent } from "react";
import type { TaskComment } from "@/types";
import { addCommentAction, deleteCommentAction } from "@/app/actions/comments";
import { formatDate } from "@/lib/format";
import Avatar from "./Avatar";
import Button from "./Button";

interface TaskCommentsProps {
  taskId: string;
  initialComments: TaskComment[];
  /** Logged-in user's name, shown next to the form (the server sets the real author) */
  authorName: string;
  /** Longest comment the form accepts */
  maxLength?: number;
}

const MIN_LENGTH = 2;

export default function TaskComments({ taskId, initialComments, authorName: author, maxLength = 280 }: TaskCommentsProps) {
  const [comments, setComments] = useState<TaskComment[]>(initialComments);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [posting, setPosting] = useState(false);

  const remaining = maxLength - text.length;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (trimmed.length < MIN_LENGTH) {
      setError(`Write at least ${MIN_LENGTH} characters.`);
      return;
    }
    if (trimmed.length > maxLength) {
      setError(`Keep it under ${maxLength} characters.`);
      return;
    }
    // Saved by a Server Action, which checks the session and validates again
    setPosting(true);
    const result = await addCommentAction(taskId, trimmed);
    setPosting(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setComments((prev) => [...prev, result.comment]);
    setText("");
    setError("");
  };

  // Optimistic delete: remove at once, put it back if the server refuses
  const removeComment = async (id: string) => {
    const previous = comments;
    setComments((prev) => prev.filter((c) => c.id !== id));
    const result = await deleteCommentAction(id);
    if (!result.ok) {
      setComments(previous);
      setError(result.error);
    }
  };

  return (
    <section className="max-w-2xl" aria-labelledby="comments-heading">
      <h2 id="comments-heading" className="mb-3 text-xl font-bold">
        Comments ({comments.length})
      </h2>

      {comments.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-4 text-sm text-muted">No comments yet. Start the discussion below.</p>
      ) : (
        <ul className="space-y-3">
          {comments.map((c) => (
            <li key={c.id} className="flex gap-3 rounded-xl border border-line bg-white p-3 sm:p-4">
              <Avatar name={c.author} size="md" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <p className="text-sm font-semibold">{c.author}</p>
                  <p className="text-xs text-muted">{formatDate(c.createdAt)}</p>
                </div>
                <p className="mt-1 break-words text-sm">{c.text}</p>
                {c.canDelete && (
                  <button
                    type="button"
                    onClick={() => removeComment(c.id)}
                    aria-label={`Delete comment by ${c.author}`}
                    className="mt-1 inline-flex min-h-8 items-center text-xs font-medium text-rose-700 hover:underline"
                  >
                    Delete
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-4 rounded-xl border border-line bg-white p-3 sm:p-4">
        <label htmlFor="comment" className="text-sm font-medium">
          Add a comment <span className="font-normal text-muted">as {author}</span>
        </label>
        <textarea
          id="comment"
          rows={3}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError("");
          }}
          aria-invalid={error !== ""}
          aria-describedby="comment-help"
          className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-2 text-base sm:text-sm"
          placeholder="Share an update or ask a question"
        />
        <div id="comment-help" className="mt-1 flex items-center justify-between text-xs">
          <span className="text-rose-700" role={error ? "alert" : undefined}>{error}</span>
          <span className={remaining < 0 ? "font-semibold text-rose-700" : "text-muted"}>{remaining >= 0 ? `${remaining} characters left` : `${-remaining} characters over`}</span>
        </div>
        <div className="mt-3 flex justify-end">
          <Button type="submit" disabled={posting}>{posting ? "Posting…" : "Post comment"}</Button>
        </div>
      </form>
    </section>
  );
}
