import type { Prisma, Priority as DbPriority, Status as DbStatus } from "@prisma/client";

/**
 * Validation for boards and tasks. Used by BOTH the Route Handlers and the Server Actions,
 * so the rules are identical whichever way data comes in.
 * Every parser returns either { data } or { errors } and never throws.
 */

export type FieldErrors = Record<string, string>;
export type Parsed<T> = { data: T; errors?: undefined } | { data?: undefined; errors: FieldErrors };

const DB_STATUSES: DbStatus[] = ["TODO", "IN_PROGRESS", "REVIEW", "DONE"];
const DB_PRIORITIES: DbPriority[] = ["LOW", "MEDIUM", "HIGH"];
const COVERS = ["/covers/b1.svg", "/covers/b2.svg", "/covers/b3.svg", "/covers/b4.svg", "/covers/b5.svg", "/covers/b6.svg"];

export const LIMITS = {
  boardName: { min: 3, max: 60 },
  boardDescription: { min: 10, max: 300 },
  category: { min: 2, max: 30 },
  taskTitle: { min: 3, max: 80 },
  taskDescription: { max: 500 },
  assignee: { max: 60 },
  tags: { max: 5, each: 20 },
};

/** MongoDB ObjectId: exactly 24 hex characters. Checked before every query by id. */
export function isObjectId(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{24}$/i.test(value);
}

/** Accepts "LOW" or "low" (the UI uses lower case). */
function readEnum<T extends string>(value: unknown, allowed: readonly T[]): T | undefined {
  if (typeof value !== "string") return undefined;
  const upper = value.trim().toUpperCase().replace("-", "_") as T;
  return allowed.includes(upper) ? upper : undefined;
}

export const parseStatus = (v: unknown) => readEnum(v, DB_STATUSES);
export const parsePriority = (v: unknown) => readEnum(v, DB_PRIORITIES);

/** Required string, trimmed, with length limits. Whitespace-only counts as empty. */
function readText(
  body: Record<string, unknown>,
  key: string,
  label: string,
  errors: FieldErrors,
  { min = 1, max }: { min?: number; max: number },
): string {
  const raw = body[key];
  if (raw === undefined || raw === null || (typeof raw === "string" && raw.trim() === "")) {
    errors[key] = `${label} is required.`;
    return "";
  }
  if (typeof raw !== "string") {
    errors[key] = `${label} must be text.`;
    return "";
  }
  const value = raw.trim();
  if (value.length < min) errors[key] = `${label} must be at least ${min} characters.`;
  else if (value.length > max) errors[key] = `${label} must be at most ${max} characters.`;
  return value;
}

/** YYYY-MM-DD that is a real calendar date. Stored as UTC midnight. */
function readDate(value: unknown): Date | undefined {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00.000Z`);
  // Rejects dates like 2026-02-31 that JavaScript would silently roll over
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? undefined : date;
}

function readTags(value: unknown, errors: FieldErrors): string[] {
  if (value === undefined) return [];
  const list = typeof value === "string" ? value.split(",") : value;
  if (!Array.isArray(list) || list.some((t) => typeof t !== "string")) {
    errors.tags = "Tags must be a list of words.";
    return [];
  }
  const tags = [...new Set(list.map((t: string) => t.trim().toLowerCase()).filter(Boolean))];
  if (tags.length > LIMITS.tags.max) errors.tags = `Use at most ${LIMITS.tags.max} tags.`;
  else if (tags.some((t) => t.length > LIMITS.tags.each)) errors.tags = `Each tag must be at most ${LIMITS.tags.each} characters.`;
  return tags;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

// ---------------------------------------------------------------- boards

export interface BoardInput {
  name: string;
  description: string;
  category: string;
  cover?: string;
}

/** partial=true is used for PATCH: only the fields that are sent are checked. */
export function parseBoardInput(body: unknown, { partial = false } = {}): Parsed<Partial<BoardInput>> {
  if (!isObject(body)) return { errors: { body: "Send a JSON object." } };
  const errors: FieldErrors = {};
  const data: Partial<BoardInput> = {};
  const want = (k: string) => !partial || body[k] !== undefined;

  if (want("name")) data.name = readText(body, "name", "Board name", errors, LIMITS.boardName);
  if (want("description"))
    data.description = readText(body, "description", "Description", errors, LIMITS.boardDescription);
  if (want("category")) data.category = readText(body, "category", "Category", errors, LIMITS.category);
  if (body.cover !== undefined) {
    if (typeof body.cover !== "string" || !COVERS.includes(body.cover)) errors.cover = "Choose one of the built-in covers.";
    else data.cover = body.cover;
  }
  if (partial && Object.keys(data).length === 0 && Object.keys(errors).length === 0)
    errors.body = "Send at least one field to update.";

  return Object.keys(errors).length ? { errors } : { data };
}

// ---------------------------------------------------------------- tasks

export interface TaskInput {
  title: string;
  description: string;
  status: DbStatus;
  priority: DbPriority;
  dueDate: Date;
  assignee: string | null;
  tags: string[];
}

export function parseTaskInput(body: unknown, { partial = false } = {}): Parsed<Partial<TaskInput>> {
  if (!isObject(body)) return { errors: { body: "Send a JSON object." } };
  const errors: FieldErrors = {};
  const data: Partial<TaskInput> = {};
  const want = (k: string) => !partial || body[k] !== undefined;

  if (want("title")) data.title = readText(body, "title", "Title", errors, LIMITS.taskTitle);

  if (body.description !== undefined) {
    if (typeof body.description !== "string") errors.description = "Description must be text.";
    else if (body.description.trim().length > LIMITS.taskDescription.max)
      errors.description = `Description must be at most ${LIMITS.taskDescription.max} characters.`;
    else data.description = body.description.trim();
  } else if (!partial) data.description = "";

  if (body.status !== undefined) {
    const s = parseStatus(body.status);
    if (!s) errors.status = "Status must be TODO, IN_PROGRESS, REVIEW or DONE.";
    else data.status = s;
  } else if (!partial) data.status = "TODO";

  if (want("priority")) {
    const p = parsePriority(body.priority);
    if (!p) errors.priority = "Priority must be LOW, MEDIUM or HIGH.";
    else data.priority = p;
  }

  if (want("dueDate")) {
    const d = readDate(body.dueDate);
    if (!d) errors.dueDate = "Due date must be a real date in YYYY-MM-DD format.";
    else data.dueDate = d;
  }

  if (body.assignee !== undefined) {
    if (body.assignee === null || (typeof body.assignee === "string" && body.assignee.trim() === "")) data.assignee = null;
    else if (typeof body.assignee !== "string") errors.assignee = "Assignee must be text.";
    else if (body.assignee.trim().length > LIMITS.assignee.max) errors.assignee = "Assignee name is too long.";
    else data.assignee = body.assignee.trim();
  } else if (!partial) data.assignee = null;

  if (want("tags")) data.tags = readTags(body.tags, errors);

  if (partial && Object.keys(data).length === 0 && Object.keys(errors).length === 0)
    errors.body = "Send at least one field to update.";

  return Object.keys(errors).length ? { errors } : { data };
}

/** A past due date is only rejected when creating (an existing task may already be overdue). */
export function isPastDate(d: Date): boolean {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return d.getTime() < today.getTime();
}

// ---------------------------------------------------------------- list query (?q=&page=...)

export interface ListQuery {
  q: string;
  page: number;
  limit: number;
  category?: string;
  status?: DbStatus;
  priority?: DbPriority;
  orderBy: Record<string, "asc" | "desc">;
}

export function parseListQuery(params: URLSearchParams, sortable: string[]): Parsed<ListQuery> {
  const errors: FieldErrors = {};
  const int = (key: string, fallback: number) => {
    const raw = params.get(key);
    if (raw === null || raw === "") return fallback;
    return /^\d+$/.test(raw) ? Number(raw) : NaN;
  };

  const page = int("page", 1);
  const limit = int("limit", 20);
  if (!Number.isInteger(page) || page < 1) errors.page = "page must be a whole number of 1 or more.";
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) errors.limit = "limit must be between 1 and 100.";

  const q = (params.get("q") ?? "").trim();
  if (q.length > 100) errors.q = "Search text is too long.";

  const category = params.get("category")?.trim() || undefined;

  let status: DbStatus | undefined;
  if (params.get("status")) {
    status = parseStatus(params.get("status"));
    if (!status) errors.status = "status must be TODO, IN_PROGRESS, REVIEW or DONE.";
  }
  let priority: DbPriority | undefined;
  if (params.get("priority")) {
    priority = parsePriority(params.get("priority"));
    if (!priority) errors.priority = "priority must be LOW, MEDIUM or HIGH.";
  }

  // sort=name or sort=-createdAt ("-" means descending)
  const sortRaw = params.get("sort") ?? "-createdAt";
  const field = sortRaw.replace(/^-/, "");
  if (!sortable.includes(field)) errors.sort = `sort must be one of: ${sortable.join(", ")} (prefix - for descending).`;
  const orderBy = { [field]: sortRaw.startsWith("-") ? "desc" : "asc" } as Record<string, "asc" | "desc">;

  return Object.keys(errors).length ? { errors } : { data: { q, page, limit, category, status, priority, orderBy } };
}

/** Case-insensitive "contains" filter for MongoDB through Prisma. */
export const contains = (q: string): Prisma.StringFilter => ({ contains: q, mode: "insensitive" });
