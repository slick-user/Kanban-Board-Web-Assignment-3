"use client";

import Button from "@/components/Button";

export default function AdminError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="rounded-xl border border-rose-200 bg-white p-6">
      <h1 className="text-xl font-bold">Could not load the admin area</h1>
      <p className="mt-2 text-sm text-muted">
        Something went wrong while reading users and boards. Try again, or return to your
        dashboard.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="button" onClick={() => reset()}>
          Try again
        </Button>
        <Button href="/dashboard" variant="secondary">
          Go to dashboard
        </Button>
      </div>
    </div>
  );
}
