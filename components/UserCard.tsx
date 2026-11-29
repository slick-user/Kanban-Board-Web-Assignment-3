import type { User } from "@/types";
import Avatar from "./Avatar";
import Badge from "./Badge";
import { formatDate } from "@/lib/format";

interface UserCardProps {
  user: User;
  taskCount: number;
}

export default function UserCard({ user, taskCount }: UserCardProps) {
  return (
    <li className="flex items-center gap-3 rounded-xl border border-line bg-white p-4">
      <Avatar name={user.name} size="md" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold break-words">{user.name}</p>
          {user.role ? <Badge label={user.role} tone="brand" /> : <Badge label="No role" tone="neutral" />}
        </div>
        <p className="mt-1 text-xs text-muted">
          {taskCount} {taskCount === 1 ? "task" : "tasks"} · added {formatDate(user.createdAt)}
        </p>
      </div>
    </li>
  );
}
