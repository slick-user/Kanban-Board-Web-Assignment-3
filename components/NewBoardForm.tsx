"use client";

import { useActionState, useState, type FormEvent } from "react";
import { createBoardAction, type BoardFormState } from "@/app/actions/boards";
import Button from "./Button";

interface Errors {
  name?: string;
  description?: string;
  category?: string;
}

interface NewBoardFormProps {
  /** Category options for the select, passed in by the page */
  categories: string[];
  /** Shortest board name the form accepts */
  minNameLength?: number;
}

const field = "min-h-10 w-full rounded-lg border border-line bg-white px-3 py-2 text-base sm:text-sm";
const initialState: BoardFormState = {};

export default function NewBoardForm({ categories, minNameLength = 3 }: NewBoardFormProps) {
  // The Server Action's return value (server-side errors) lands in `state`;
  // `pending` is true while the action runs.
  const [state, formAction, pending] = useActionState(createBoardAction, initialState);

  const [name, setName] = useState(state.values?.name ?? "");
  const [description, setDescription] = useState(state.values?.description ?? "");
  const [category, setCategory] = useState(state.values?.category ?? "");
  const [errors, setErrors] = useState<Errors>({});

  // Instant checks in the browser. The server checks the same rules again.
  const handleSubmit = (ev: FormEvent<HTMLFormElement>) => {
    const e: Errors = {};
    if (name.trim().length < minNameLength) e.name = `Enter a board name with at least ${minNameLength} characters.`;
    if (description.trim().length < 10) e.description = "Describe the board in at least 10 characters.";
    if (!category) e.category = "Choose a category.";
    setErrors(e);
    if (Object.keys(e).length > 0) ev.preventDefault(); // stop: don't call the server
  };

  // Browser errors first, then anything the server rejected
  const shown: Errors = {
    name: errors.name ?? state.fields?.name,
    description: errors.description ?? state.fields?.description,
    category: errors.category ?? state.fields?.category,
  };
  const err = (msg?: string) => msg && <p className="mt-1 text-xs text-rose-700">{msg}</p>;

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="space-y-5 rounded-xl border border-line bg-white p-4 sm:p-6">
      {state.error && (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {state.error}
        </p>
      )}
      <div>
        <label htmlFor="name" className="mb-1 block text-sm font-medium">Board name</label>
        <input id="name" name="name" className={field} value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!shown.name} />
        {err(shown.name)}
      </div>
      <div>
        <label htmlFor="desc" className="mb-1 block text-sm font-medium">Description</label>
        <textarea id="desc" name="description" rows={3} className={field} value={description} onChange={(e) => setDescription(e.target.value)} aria-invalid={!!shown.description} />
        {err(shown.description)}
      </div>
      <div>
        <label htmlFor="cat" className="mb-1 block text-sm font-medium">Category</label>
        <select id="cat" name="category" className={field} value={category} onChange={(e) => setCategory(e.target.value)} aria-invalid={!!shown.category}>
          <option value="">Select a category</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        {err(shown.category)}
      </div>
      <Button type="submit" disabled={pending}>{pending ? "Creating…" : "Create board"}</Button>
    </form>
  );
}
