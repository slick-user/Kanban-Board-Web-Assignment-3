"use client";

import { useState, type FormEvent } from "react";
import type { Priority, Task } from "@/types";
import type { FieldErrors } from "@/lib/board-validation";
import { todayISO } from "@/lib/format";
import Button from "./Button";

/** What the parent's save returns: null on success, otherwise the server's errors */
export type SaveResult = { error: string; fields?: FieldErrors } | null;

interface AddTaskFormProps {
  boardId: string;
  /** Saves through a Server Action; the form waits for it and shows any server errors */
  onAdd: (task: Task) => Promise<SaveResult>;
  /** Names offered in the assignee dropdown (registered users), passed in by the page */
  assignees: string[];
  onCancel: () => void;
  /** When given, the form edits this task instead of creating a new one */
  initialTask?: Task;
}

interface Errors {
  title?: string;
  assignee?: string;
  dueDate?: string;
  priority?: string;
}

const field = "min-h-10 w-full rounded-lg border border-line px-3 py-2 text-base sm:text-sm";

export default function AddTaskForm({ boardId, onAdd, assignees, onCancel, initialTask }: AddTaskFormProps) {
  const editing = initialTask !== undefined;
  const [title, setTitle] = useState(initialTask?.title ?? "");
  const [description, setDescription] = useState(initialTask?.description ?? "");
  const [assignee, setAssignee] = useState(initialTask?.assignee ?? "");
  const [dueDate, setDueDate] = useState(initialTask?.dueDate ?? "");
  const [priority, setPriority] = useState<Priority | "">(initialTask?.priority ?? "");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const validate = (): Errors => {
    const e: Errors = {};
    if (title.trim().length < 3) e.title = "Enter a title with at least 3 characters.";
    if (!assignee) e.assignee = "Choose who will do this task.";
    if (!dueDate) e.dueDate = "Pick a due date.";
    // an existing task may already be overdue; only block a newly chosen past date
    else if (dueDate < todayISO() && dueDate !== initialTask?.dueDate) e.dueDate = "The due date cannot be in the past.";
    if (!priority) e.priority = "Select a priority.";
    return e;
  };

  const handleSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    setFormError("");
    if (Object.keys(e).length > 0 || !priority) return;
    const fields = { title: title.trim(), description: description.trim(), priority, assignee, dueDate };

    setSaving(true);
    const result = await onAdd(
      initialTask
        ? { ...initialTask, ...fields }
        : { id: "", boardId, status: "todo", tags: [], ...fields }
    );
    setSaving(false);
    // The server validates again; show anything it rejected next to the right field
    if (result) {
      setFormError(result.error);
      if (result.fields) setErrors(result.fields as Errors);
    }
  };

  const err = (msg?: string) => msg && <p className="mt-1 text-xs text-rose-700">{msg}</p>;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {formError && (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {formError}
        </p>
      )}
      <div>
        <label htmlFor="title" className="mb-1 block text-sm font-medium">Title</label>
        <input id="title" className={field} value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={!!errors.title} />
        {err(errors.title)}
      </div>
      <div>
        <label htmlFor="description" className="mb-1 block text-sm font-medium">Description (optional)</label>
        <textarea id="description" rows={3} className={field} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="assignee" className="mb-1 block text-sm font-medium">Assignee</label>
          <select id="assignee" className={field} value={assignee} onChange={(e) => setAssignee(e.target.value)} aria-invalid={!!errors.assignee}>
            <option value="">Select a person</option>
            {assignees.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
            {assignee && !assignees.includes(assignee) && (
              <option value={assignee}>{assignee}</option>
            )}
          </select>
          {err(errors.assignee)}
        </div>
        <div>
          <label htmlFor="priority" className="mb-1 block text-sm font-medium">Priority</label>
          <select id="priority" className={field} value={priority} onChange={(e) => setPriority(e.target.value as Priority | "")} aria-invalid={!!errors.priority}>
            <option value="">Select priority</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
          {err(errors.priority)}
        </div>
      </div>
      <div>
        <label htmlFor="dueDate" className="mb-1 block text-sm font-medium">Due date</label>
        <input id="dueDate" type="date" className={field} value={dueDate} onChange={(e) => setDueDate(e.target.value)} aria-invalid={!!errors.dueDate} />
        {err(errors.dueDate)}
      </div>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Add task"}</Button>
      </div>
    </form>
  );
}
