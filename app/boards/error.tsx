"use client";

import ErrorPanel from "@/components/ErrorPanel";

// error.tsx must be a Client Component: it receives reset() to retry
export default function BoardsError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <ErrorPanel
      title="Could not load your boards"
      message="Something went wrong while reading your boards. Please try again."
      onRetry={reset}
      backHref="/dashboard"
      backLabel="Go to dashboard"
    />
  );
}
