export type Status = "todo" | "in-progress" | "review" | "done";
export type Priority = "low" | "medium" | "high";

export interface Task {
  id: string;
  boardId: string;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  assignee: string;
  dueDate: string; // YYYY-MM-DD
  tags: string[];
}

export interface Board {
  id: string;
  name: string;
  description: string;
  category: string;
  cover: string;
  createdAt: string; // YYYY-MM-DD
}

export type BoardWithCount = Board & { taskCount: number };

export interface User {
  id: string;
  name: string;
  role?: string; // e.g. "Developer", "Designer", "Product", "QA"; optional
  createdAt: string; // YYYY-MM-DD
}

export interface CreateUserInput {
  name: string;
  role?: string;
}

export interface DropTarget {
  status: Status;
  beforeId: string | null; // insert before this task, or null for the end of the column
}

export interface TaskComment {
  id: string;
  taskId: string;
  author: string;
  text: string;
  /** ISO date (YYYY-MM-DD) */
  createdAt: string;
  /** Whether the logged-in user may delete it (worked out on the server) */
  canDelete?: boolean;
}
