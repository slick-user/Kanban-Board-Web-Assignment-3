"use client";

import { useState } from "react";
import Avatar from "./Avatar";

export interface WorkloadRow {
  name: string;
  open: number;
  done: number;
  overdue: number;
}

interface WorkloadPanelProps {
  rows: WorkloadRow[];
  /** Assignee currently used as the board filter, or "all" */
  selected: string;
  onSelect: (name: string) => void;
}

export default function WorkloadPanel({ rows, selected, onSelect }: WorkloadPanelProps) {
  const [open, setOpen] = useState(true);

  return (
    <section className="mb-6 rounded-xl border border-line bg-white" aria-labelledby="workload-heading">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="workload-list"
        className="flex min-h-11 w-full items-center justify-between px-4 py-2 text-left"
      >
        <h2 id="workload-heading" className="text-sm font-semibold">Team workload</h2>
        <span className="text-xs text-muted">{open ? "Hide" : "Show"}</span>
      </button>

      {open && (
        <ul id="workload-list" className="grid gap-2 border-t border-line p-3 sm:grid-cols-2 lg:grid-cols-4">
          {rows.map((r) => {
            const total = r.open + r.done;
            const percent = total === 0 ? 0 : Math.round((r.done / total) * 100);
            const active = selected === r.name;
            return (
              <li key={r.name}>
                <button
                  type="button"
                  // Clicking the selected person again clears the filter
                  onClick={() => onSelect(active ? "all" : r.name)}
                  aria-pressed={active}
                  className={`flex w-full flex-col gap-2 rounded-lg border p-3 text-left transition-colors ${active ? "border-brand bg-brand/5" : "border-line hover:border-brand/50"}`}
                >
                  <span className="flex items-center gap-2">
                    <Avatar name={r.name} />
                    <span className="truncate text-sm font-medium">{r.name}</span>
                  </span>
                  <span className="flex flex-wrap gap-x-3 text-xs text-muted">
                    <span>{r.open} open</span>
                    <span>{r.done} done</span>
                    {r.overdue > 0 && <span className="font-semibold text-rose-700">{r.overdue} overdue</span>}
                  </span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-ink/10" aria-label={`${percent}% of ${r.name}'s tasks done`}>
                    <span className="block h-full bg-emerald-600 transition-all" style={{ width: `${percent}%` }} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
