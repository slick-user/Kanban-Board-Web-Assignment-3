"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth-helpers";
import { parseBoardInput, type BoardInput, type FieldErrors } from "@/lib/board-validation";
import { prisma } from "@/lib/prisma";

/** State shown by the new-board form (useActionState). */
export interface BoardFormState {
  error?: string;
  fields?: FieldErrors;
  /** What the user typed, so the form keeps it after a failed submit */
  values?: { name: string; description: string; category: string };
}

const COVERS = ["/covers/b1.svg", "/covers/b2.svg", "/covers/b3.svg", "/covers/b4.svg", "/covers/b5.svg", "/covers/b6.svg"];

/**
 * Server Action behind the "Create a board" form.
 * Signature (prevState, formData) is what React's useActionState expects.
 */
export async function createBoardAction(_prev: BoardFormState, formData: FormData): Promise<BoardFormState> {
  const values = {
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
    category: String(formData.get("category") ?? ""),
  };

  // Checked here on the server, not just by hiding the page
  const session = await getSession();
  if (!session) return { error: "Your session has ended. Please log in again.", values };

  const parsed = parseBoardInput(values);
  if (parsed.errors) return { error: "Please fix the highlighted fields.", fields: parsed.errors, values };
  const input = parsed.data as BoardInput;

  let boardId: string;
  try {
    const board = await prisma.board.create({
      data: {
        ...input,
        // a cover picked by name length, so new boards don't all look the same
        cover: COVERS[input.name.length % COVERS.length],
        ownerId: session.user.id,
      },
      select: { id: true },
    });
    boardId = board.id;
  } catch (err) {
    console.error("[createBoardAction]", err);
    return { error: "Could not save the board. Please try again.", values };
  }

  revalidatePath("/boards");
  revalidatePath("/dashboard");
  // redirect() must be called outside try/catch (it works by throwing)
  redirect(`/boards/${boardId}`);
}
