import type { Metadata } from "next";
import Link from "next/link";
import UserList from "@/components/UserList";

export const metadata: Metadata = {
  title: "Team",
  description: "Everyone who can be assigned tasks: seed users plus any created this session, with role and task count.",
};

export default function TeamPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Team</h1>
        <p className="mt-1 text-sm text-muted">
          These are the assignees you can pick when adding a task. Seed users are hard-coded; anyone created on the{" "}
          <Link href="/login" className="font-medium text-brand hover:underline">login page</Link> is added on top for this session.
        </p>
      </div>
      <UserList />
    </div>
  );
}
