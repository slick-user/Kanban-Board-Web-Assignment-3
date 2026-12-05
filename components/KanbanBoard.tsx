"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type MouseEvent } from "react";
import type { Board, DropTarget, Priority, Status, Task } from "@/types";
import { createTaskAction, deleteTaskAction, moveTaskAction, updateTaskAction, type TaskResult } from "@/app/actions/tasks";
import { STATUSES, STATUS_LABEL } from "@/lib/kanban";
import AddTaskForm, { type SaveResult } from "./AddTaskForm";
import Button from "./Button";
import Column from "./Column";
import ContextMenu, { type MenuEntry } from "./ContextMenu";
import Modal from "./Modal";
import TaskFilterBar, { type PriorityFilter, type TaskSort } from "./TaskFilterBar";
import { getDueState, type DueState } from "@/lib/due";
import { todayISO } from "@/lib/format";
import Toast from "./Toast";
import WorkloadPanel, { type WorkloadRow } from "./WorkloadPanel";

interface KanbanBoardProps {
  board: Board;
  /** Loaded from MongoDB by the Server Component page */
  initialTasks: Task[];
  /** Names for the assignee dropdown */
  assignees: string[];
}

interface MenuState {
  x: number;
  y: number;
  taskId: string;
}

const PRIORITIES: Priority[] = ["low", "medium", "high"];
const taskPath = (t: Task) => `/boards/${t.boardId}/tasks/${t.id}`;

export default function KanbanBoard({ board, initialTasks, assignees: userNames }: KanbanBoardProps) {
  const router = useRouter();
  const [items, setItems] = useState<Task[]>(initialTasks);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [query, setQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("all");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [sort, setSort] = useState<TaskSort>("board");

  // "Today" is read in the browser after the first render, so the server HTML and the
  // first client render match (no hydration mismatch); badges appear right after.
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => setToday(todayISO()), []);

  const dueById = useMemo(() => {
    const map: Record<string, DueState> = {};
    if (today) for (const t of items) map[t.id] = getDueState(t, today);
    return map;
  }, [items, today]);
  const overdueCount = Object.values(dueById).filter((d) => d === "overdue").length;

  // One row per assignee, worked out from the live task list so it updates as cards move
  const workload = useMemo(() => {
    const byName = new Map<string, WorkloadRow>();
    for (const t of items) {
      const row = byName.get(t.assignee) ?? { name: t.assignee, open: 0, done: 0, overdue: 0 };
      if (t.status === "done") row.done++;
      else row.open++;
      if (dueById[t.id] === "overdue") row.overdue++;
      byName.set(t.assignee, row);
    }
    // Busiest people first
    return [...byName.values()].sort((a, b) => b.open - a.open || a.name.localeCompare(b.name));
  }, [items, dueById]);

  // Only the cards shown change; the progress bar still counts every task on the board
  const visibleTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = items.filter(
      (t) =>
        (priorityFilter === "all" || t.priority === priorityFilter) &&
        (assigneeFilter === "all" || t.assignee === assigneeFilter) &&
        (!overdueOnly || dueById[t.id] === "overdue") &&
        (q === "" || t.title.toLowerCase().includes(q) || t.tags.some((tag) => tag.toLowerCase().includes(q)))
    );
    // ISO dates (YYYY-MM-DD) sort correctly as plain strings
    return sort === "due" ? [...filtered].sort((a, b) => a.dueDate.localeCompare(b.dueDate)) : filtered;
  }, [items, query, priorityFilter, assigneeFilter, overdueOnly, dueById, sort]);

  const assignees = useMemo(
    () => [...new Set([...userNames, ...items.map((t) => t.assignee)])].sort(),
    [userNames, items]
  );

  /**
   * Optimistic update: change the screen first so it feels instant, then save with a
   * Server Action. If the server says no, put the old list back and show why.
   */
  const saveOrRollback = async (previous: Task[], save: () => Promise<TaskResult | { ok: true } | { ok: false; error: string }>) => {
    const result = await save();
    if (!result.ok) {
      setItems(previous);
      setToast(result.error);
      return false;
    }
    return true;
  };

  const clearFilters = () => {
    setQuery("");
    setPriorityFilter("all");
    setAssigneeFilter("all");
    setOverdueOnly(false);
    setSort("board");
  };

  // Move a task to a column, optionally before another task (order = array order)
  const moveTask = (id: string, status: Status, beforeId: string | null = null) =>
    setItems((prev) => {
      const task = prev.find((t) => t.id === id);
      if (!task) return prev;
      const rest = prev.filter((t) => t.id !== id);
      const moved = { ...task, status };
      const idx = beforeId ? rest.findIndex((t) => t.id === beforeId) : -1;
      return idx === -1 ? [...rest, moved] : [...rest.slice(0, idx), moved, ...rest.slice(idx)];
    });

  const changeStatus = async (id: string, status: Status, beforeId: string | null = null) => {
    const previous = items;
    moveTask(id, status, beforeId);
    if (await saveOrRollback(previous, () => moveTaskAction(id, status))) setToast(`Moved to ${STATUS_LABEL[status]}.`);
  };

  const changePriority = async (id: string, priority: Priority) => {
    const previous = items;
    setItems((prev) => prev.map((t) => (t.id === id ? { ...t, priority } : t)));
    if (await saveOrRollback(previous, () => updateTaskAction(id, { priority }))) setToast(`Priority set to ${priority}.`);
  };

  // Add and edit wait for the server, so the form can show server-side errors
  const addTask = async (task: Task): Promise<SaveResult> => {
    const { title, description, priority, assignee, dueDate } = task;
    const result = await createTaskAction(board.id, { title, description, priority, assignee, dueDate });
    if (!result.ok) return result;
    setItems((prev) => [...prev, result.task]);
    setModalOpen(false);
    setToast(`Added "${result.task.title}" to To do.`);
    return null;
  };

  const updateTask = async (task: Task): Promise<SaveResult> => {
    const { title, description, priority, assignee, dueDate } = task;
    const result = await updateTaskAction(task.id, { title, description, priority, assignee, dueDate });
    if (!result.ok) return result;
    setItems((prev) => prev.map((t) => (t.id === task.id ? result.task : t)));
    setEditingId(null);
    setToast(`Saved "${result.task.title}".`);
    return null;
  };

  const confirmDelete = async () => {
    const task = items.find((t) => t.id === deletingId);
    if (!task) return;
    const previous = items;
    setItems((prev) => prev.filter((t) => t.id !== task.id));
    setDeletingId(null);
    if (await saveOrRollback(previous, () => deleteTaskAction(task.id))) setToast(`Deleted "${task.title}".`);
  };

  const clearDrag = () => {
    setDraggingId(null);
    setDropTarget(null);
  };

  const handleDrop = () => {
    const task = items.find((t) => t.id === draggingId);
    if (task && dropTarget) {
      // Only a change of column is saved; the order inside a column is just on screen
      if (task.status !== dropTarget.status) changeStatus(task.id, dropTarget.status, dropTarget.beforeId);
      else moveTask(task.id, dropTarget.status, dropTarget.beforeId);
    }
    clearDrag();
  };

  const openMenu = (e: MouseEvent<HTMLElement>, taskId: string) => {
    e.preventDefault();
    let { clientX: x, clientY: y } = e;
    if (!x && !y) {
      // opened with the keyboard: anchor to the card
      const r = e.currentTarget.getBoundingClientRect();
      x = r.left + 16;
      y = r.top + 16;
    }
    setMenu({ x, y, taskId });
  };

  const closeModal = useCallback(() => setModalOpen(false), []);
  const closeEdit = useCallback(() => setEditingId(null), []);
  const closeDelete = useCallback(() => setDeletingId(null), []);
  const closeToast = useCallback(() => setToast(""), []);
  const closeMenu = useCallback(() => setMenu(null), []);

  const buildMenu = (task: Task): MenuEntry[] => {
    const isNew = task.id.startsWith("new-");
    const path = taskPath(task);
    return [
      { type: "item", label: "Edit task", onSelect: () => setEditingId(task.id) },
      { type: "item", label: "Open task page", disabled: isNew, onSelect: () => router.push(path) },
      { type: "item", label: "Open in new tab", disabled: isNew, onSelect: () => window.open(path, "_blank", "noopener") },
      {
        type: "item",
        label: "Open in new window",
        disabled: isNew,
        onSelect: () => window.open(path, "_blank", "popup=yes,width=1100,height=800,noopener"),
      },
      {
        type: "item",
        label: "Copy link",
        disabled: isNew,
        onSelect: async () => {
          try {
            await navigator.clipboard.writeText(`${window.location.origin}${path}`);
            setToast("Link copied.");
          } catch {
            setToast("Could not copy the link.");
          }
        },
      },
      { type: "separator" },
      { type: "label", label: "Priority" },
      ...PRIORITIES.map((p): MenuEntry => ({
        type: "item",
        label: p[0].toUpperCase() + p.slice(1),
        checked: task.priority === p,
        onSelect: () => changePriority(task.id, p),
      })),
      { type: "separator" },
      { type: "label", label: "Move to" },
      ...STATUSES.map((s): MenuEntry => ({
        type: "item",
        label: s.label,
        checked: task.status === s.key,
        onSelect: () => changeStatus(task.id, s.key),
      })),
      { type: "separator" },
      { type: "item", label: "Delete task", onSelect: () => setDeletingId(task.id) },
    ];
  };

  const editingTask = editingId ? items.find((t) => t.id === editingId) : undefined;
  const deletingTask = deletingId ? items.find((t) => t.id === deletingId) : undefined;
  const menuTask = menu ? items.find((t) => t.id === menu.taskId) : undefined;
  const done = items.filter((t) => t.status === "done").length;
  const percent = items.length === 0 ? 0 : Math.round((done / items.length) * 100);

  const cardHandlers = {
    // delay so the browser captures the drag image before the card dims
    onDragStart: (id: string) => setTimeout(() => setDraggingId(id), 0),
    onDragEnd: clearDrag,
    onPriorityChange: changePriority,
    onStatusChange: changeStatus,
    onContextMenu: openMenu,
    onEdit: (id: string) => setEditingId(id),
    onDelete: (id: string) => setDeletingId(id),
  };

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{board.name}</h1>
          <p className="mt-1 text-muted">{board.description}</p>
          <p className="mt-2 hidden text-xs text-muted md:block">Drag cards to move them, click to expand, right-click for more.</p>
          <p className="mt-2 text-xs text-muted md:hidden">Tap a card to expand it, then change its priority or column.</p>
        </div>
        <Button className="w-full sm:w-auto" onClick={() => setModalOpen(true)}>Add task</Button>
      </div>

      <div className="mb-6">
        <div className="mb-1 flex justify-between text-sm text-muted">
          <span>{done} of {items.length} tasks done</span>
          <span>{percent}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Board progress">
          <div className="h-full bg-brand transition-all" style={{ width: `${percent}%` }} />
        </div>
      </div>

      <WorkloadPanel rows={workload} selected={assigneeFilter} onSelect={setAssigneeFilter} />

      <TaskFilterBar
        query={query}
        onQueryChange={setQuery}
        priority={priorityFilter}
        onPriorityChange={setPriorityFilter}
        assignee={assigneeFilter}
        onAssigneeChange={setAssigneeFilter}
        assignees={assignees}
        overdueOnly={overdueOnly}
        onOverdueOnlyChange={setOverdueOnly}
        overdueCount={overdueCount}
        sort={sort}
        onSortChange={setSort}
        shown={visibleTasks.length}
        total={items.length}
        onClear={clearFilters}
      />

      <div className="relative -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:px-6 md:mx-0 md:grid md:grid-cols-2 md:gap-4 md:overflow-visible md:px-0 md:pb-0 xl:grid-cols-4">
        {STATUSES.map((s) => (
          <Column
            key={s.key}
            status={s.key}
            title={s.label}
            tasks={visibleTasks.filter((t) => t.status === s.key)}
            draggingId={draggingId}
            dropTarget={dropTarget}
            onDropTargetChange={setDropTarget}
            onDrop={handleDrop}
            cardHandlers={cardHandlers}
            dueById={dueById}
          />
        ))}
      </div>

      {menu && menuTask && <ContextMenu x={menu.x} y={menu.y} entries={buildMenu(menuTask)} onClose={closeMenu} />}

      <Modal open={modalOpen} title="Add a task" onClose={closeModal}>
        <AddTaskForm boardId={board.id} onAdd={addTask} assignees={assignees} onCancel={closeModal} />
      </Modal>
      <Modal open={editingTask !== undefined} title="Edit task" onClose={closeEdit}>
        {editingTask && (
          <AddTaskForm key={editingTask.id} boardId={board.id} initialTask={editingTask} onAdd={updateTask} assignees={assignees} onCancel={closeEdit} />
        )}
      </Modal>
      <Modal open={deletingTask !== undefined} title="Delete task?" onClose={closeDelete}>
        <p className="text-sm text-muted">
          &ldquo;{deletingTask?.title}&rdquo; will be removed from this board. This cannot be undone.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={closeDelete}>Cancel</Button>
          <Button variant="danger" onClick={confirmDelete}>Delete task</Button>
        </div>
      </Modal>
      {toast && <Toast message={toast} onClose={closeToast} />}
    </div>
  );
}
