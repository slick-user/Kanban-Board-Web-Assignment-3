"use client";

import ErrorPanel from "@/components/ErrorPanel";

// error.tsx must be a Client Component: it receives reset() to retry
export default function BoardError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <ErrorPanel
      title="Could not load this board"
      message="Something went wrong while reading the board and its tasks. Please try again."
      onRetry={reset}
      backHref="/boards"
      backLabel="Back to boards"
    />
  );
}
