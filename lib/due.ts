import type { Task } from "@/types";

export type DueState = "overdue" | "soon" | null;

/** Tasks due within this many days (and not done) count as "due soon" */
export const DUE_SOON_DAYS = 3;

function daysBetween(fromISO: string, toISO: string): number {
  const ms = Date.parse(`${toISO}T00:00:00Z`) - Date.parse(`${fromISO}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

/** Done tasks are never overdue; others are overdue before today, "soon" within DUE_SOON_DAYS */
export function getDueState(task: Pick<Task, "dueDate" | "status">, todayISO: string): DueState {
  if (task.status === "done") return null;
  const days = daysBetween(todayISO, task.dueDate);
  if (days < 0) return "overdue";
  if (days <= DUE_SOON_DAYS) return "soon";
  return null;
}
