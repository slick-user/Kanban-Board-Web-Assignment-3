import type { Metadata } from "next";

import Button from "@/components/Button";

export const metadata: Metadata = {
  title: "Access denied",
  description: "You do not have permission to view this page.",
};

export default function ForbiddenPage() {
  return (
    <div className="py-20 text-center">
      <p className="text-6xl font-bold text-brand">403</p>
      <h1 className="mt-4 text-2xl font-bold">You do not have access to this page</h1>
      <p className="mt-2 text-muted">
        This area is restricted to administrators. If you think this is a mistake,
        sign in with an admin account.
      </p>
      <div className="mt-6 flex justify-center gap-2">
        <Button href="/dashboard">Go to dashboard</Button>
        <Button href="/" variant="secondary">
          Go home
        </Button>
      </div>
    </div>
  );
}
