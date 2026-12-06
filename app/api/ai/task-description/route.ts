import { NextResponse } from "next/server";
import { generateObject } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { z } from "zod";

import { requireApiUser } from "@/lib/auth-helpers";
import { cleanText, isObjectId } from "@/lib/validation";

type RateBucket = { count: number; resetAt: number };
const buckets = new Map<string, RateBucket>();
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 8;

function rateLimit(key: string): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (bucket.count >= MAX_REQUESTS) return false;
  bucket.count += 1;
  return true;
}

function getModel() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  const provider = createOpenAI({ apiKey, baseURL: process.env.OPENAI_BASE_URL || undefined });
  const model = process.env.AI_MODEL || "gpt-4o-mini";
  return provider(model);
}

const suggestionSchema = z.object({
  title: z.string().min(3).max(120).describe("Short, actionable task title."),
  description: z.string().min(10).max(700).describe("2-4 plain sentences describing goal, key work, and done condition."),
  priority: z.enum(["low", "medium", "high"]).describe("Suggested task priority."),
});

export async function POST(request: Request) {
  const authz = await requireApiUser(request);
  if ("error" in authz) return authz.error;

  if (!rateLimit(`ai:${authz.session.user.id}`)) {
    return NextResponse.json({ error: "Too many AI requests. Please wait a minute and try again." }, { status: 429 });
  }

  const model = getModel();
  if (!model) {
    return NextResponse.json(
      { error: "AI is not configured. Add OPENAI_API_KEY on the server." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const input = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const title = cleanText(input.title, 120);
  const context = cleanText(input.context, 500);
  const priority = cleanText(input.priority, 20);
  const boardId = typeof input.boardId === "string" ? input.boardId : undefined;
  if (boardId && !isObjectId(boardId)) {
    return NextResponse.json({ error: "Invalid board id." }, { status: 400 });
  }
  if ((!title || title.length < 3) && (!context || context.length < 5)) {
    return NextResponse.json({ error: "Provide a task title or a bit of context for the AI." }, { status: 400 });
  }

  const prompt = [
    "Draft a Kanban task for a student/team task board.",
    title ? `Current title: "${title}"` : "No title yet; propose a clear title.",
    priority ? `Current priority: ${priority}.` : "Choose an appropriate priority.",
    context ? `User context/notes: ${context}` : "",
    "Rules:",
    "- Return structured fields: title, description, priority.",
    "- Description must be plain text, 2 to 4 short sentences.",
    "- Mention goal, key work, and a concrete done condition.",
    "- Do not invent assignees, due dates, tags, or external systems.",
    "- Keep description under 700 characters.",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const { object } = await generateObject({
      model,
      schema: suggestionSchema,
      prompt,
      maxOutputTokens: 220,
      temperature: 0.4,
    });

    const suggestion = {
      title: cleanText(object.title, 120) ?? title ?? "Untitled task",
      description: cleanText(object.description, 1000) ?? "",
      priority: object.priority,
    };
    if (!suggestion.description) {
      return NextResponse.json({ error: "The AI returned an empty description. Try again." }, { status: 502 });
    }

    return NextResponse.json({ ok: true, suggestion });
  } catch (error) {
    console.error("AI task description failed", error);
    return NextResponse.json({ error: "Could not generate a task suggestion right now." }, { status: 500 });
  }
}
