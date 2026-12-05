import type { Metadata } from "next";
import NewBoardForm from "@/components/NewBoardForm";
import { requireCallerFor } from "@/lib/access";
import { DEFAULT_CATEGORIES } from "@/lib/kanban";

export const metadata: Metadata = {
  title: "New board",
  description: "Create a new Kanban board with a name, description and category.",
};

export const dynamic = "force-dynamic";

export default async function NewBoardPage() {
  // Only logged-in users can create boards; the Server Action checks again on submit
  await requireCallerFor("/boards/new");

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-bold sm:text-3xl">Create a board</h1>
      <NewBoardForm categories={DEFAULT_CATEGORIES} minNameLength={3} />
    </div>
  );
}
