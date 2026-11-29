"use client";

import { tasks as mockTasks } from "@/data";
import { useUsers } from "./UserProvider";
import UserCard from "./UserCard";
import EmptyState from "./EmptyState";

export default function UserList() {
  const { users, currentUser } = useUsers();

  const countFor = (name: string) =>
    mockTasks.filter((t) => t.assignee.toLowerCase() === name.trim().toLowerCase()).length;

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted" aria-live="polite">
        {users.length} {users.length === 1 ? "user" : "users"}
        {currentUser ? ` · you are ${currentUser.name}` : ""}
      </p>
      {users.length === 0 ? (
        <EmptyState title="No users" message="No users yet. Create one from the login page." />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {users.map((u) => (
            <UserCard key={u.id} user={u} taskCount={countFor(u.name)} />
          ))}
        </ul>
      )}
      <p className="text-xs text-muted">
        Task counts reflect the mock dataset; tasks added on a board in this session are not persisted. New users can be created on the login page.
      </p>
    </div>
  );
}
