"use client";

import Button from "./Button";

interface ErrorPanelProps {
  title: string;
  message: string;
  /** Next.js passes reset() to error.tsx; it re-renders the failed segment */
  onRetry: () => void;
  backHref: string;
  backLabel: string;
}

/**
 * Friendly error box used by the error.tsx files. It never shows error.message or a stack
 * trace, so database details can't reach the user.
 */
export default function ErrorPanel({ title, message, onRetry, backHref, backLabel }: ErrorPanelProps) {
  return (
    <div role="alert" className="rounded-xl border border-rose-200 bg-white p-6">
      <h1 className="text-xl font-bold">{title}</h1>
      <p className="mt-2 text-sm text-muted">{message}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="button" onClick={onRetry}>Try again</Button>
        <Button href={backHref} variant="secondary">{backLabel}</Button>
      </div>
    </div>
  );
}
