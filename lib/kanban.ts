import type { Board as DbBoard, Priority as DbPriority, Status as DbStatus, Task as DbTask } from "@prisma/client";
import type { Board, Priority, Status, Task } from "@/types";

/** The four columns, in board order (moved here from the old mock data file). */
export const STATUSES: { key: Status; label: string }[] = [
  { key: "todo", label: "To do" },
  { key: "in-progress", label: "In progress" },
  { key: "review", label: "In review" },
  { key: "done", label: "Done" },
];

export const STATUS_LABEL: Record<Status, string> = {
  todo: "To do",
  "in-progress": "In progress",
  review: "In review",
  done: "Done",
};

/** Default categories offered by the new-board form (boards may also use others). */
export const DEFAULT_CATEGORIES = ["Design", "Marketing", "Product", "Security", "Study"];

// The database stores enums in UPPER_CASE; the UI (from Assignment 3) uses lower-case.
const STATUS_TO_DB: Record<Status, DbStatus> = {
  todo: "TODO",
  "in-progress": "IN_PROGRESS",
  review: "REVIEW",
  done: "DONE",
};
const STATUS_FROM_DB: Record<DbStatus, Status> = {
  TODO: "todo",
  IN_PROGRESS: "in-progress",
  REVIEW: "review",
  DONE: "done",
};

export const toDbStatus = (s: Status): DbStatus => STATUS_TO_DB[s];
export const toDbPriority = (p: Priority): DbPriority => p.toUpperCase() as DbPriority;

/** Dates are stored as UTC midnight, so the YYYY-MM-DD part is the calendar date. */
export const toISODate = (d: Date): string => d.toISOString().slice(0, 10);

/** Convert a database task into the shape the Assignment 3 components expect. */
export function toUiTask(t: DbTask): Task {
  return {
    id: t.id,
    boardId: t.boardId,
    title: t.title,
    description: t.description,
    status: STATUS_FROM_DB[t.status],
    priority: t.priority.toLowerCase() as Priority,
    assignee: t.assignee ?? "Unassigned",
    dueDate: toISODate(t.dueDate),
    tags: t.tags,
  };
}

export function toUiBoard(b: Pick<DbBoard, "id" | "name" | "description" | "category" | "cover" | "createdAt">): Board {
  return {
    id: b.id,
    name: b.name,
    description: b.description,
    category: b.category,
    cover: b.cover,
    createdAt: toISODate(b.createdAt),
  };
}
