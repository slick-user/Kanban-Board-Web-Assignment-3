"use client";

import ErrorPanel from "@/components/ErrorPanel";

// error.tsx must be a Client Component: it receives reset() to retry
export default function TaskError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <ErrorPanel
      title="Could not load this task"
      message="Something went wrong while reading the task and its comments. Please try again."
      onRetry={reset}
      backHref="/boards"
      backLabel="Back to boards"
    />
  );
}
