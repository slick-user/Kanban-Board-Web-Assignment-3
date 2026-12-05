import { getSessionFromRequest } from "@/lib/auth-helpers";
import type { FieldErrors } from "@/lib/board-validation";

/**
 * Shared Route Handler helpers. Every error response has the same shape:
 *   { "error": "Human readable message" }        (+ "fields" for validation errors)
 */

export function jsonError(message: string, status: number, fields?: FieldErrors) {
  return Response.json(fields ? { error: message, fields } : { error: message }, { status });
}

export const badRequest = (fields: FieldErrors) => jsonError("Invalid input", 400, fields);
export const unauthorized = () => jsonError("You must be logged in", 401);
export const notFound = (what: string) => jsonError(`${what} not found`, 404);

/** Read a JSON body without throwing on malformed JSON. */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}

/** The caller's identity as far as authorisation is concerned. */
export interface Caller {
  id: string;
  isAdmin: boolean;
}

/** Returns the caller, or null when there is no valid session (the handler then answers 401). */
export async function getCaller(request: Request): Promise<Caller | null> {
  const session = await getSessionFromRequest(request).catch(() => null);
  if (!session) return null;
  return { id: session.user.id, isAdmin: session.user.role === "ADMIN" };
}

/**
 * Wraps a handler so an unexpected error becomes a generic 500.
 * The real error is logged on the server; no stack trace or Prisma message reaches the client.
 */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      console.error("[api]", err);
      return jsonError("Something went wrong. Please try again.", 500);
    }
  };
}
