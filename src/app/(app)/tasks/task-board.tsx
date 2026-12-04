"use client";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { formatDate } from "@/lib/format";
import { TASK_STATUSES, type TaskStatus } from "@/lib/types";
import { setTaskStatus } from "./actions";

export type BoardTask = {
  id: string; title: string; status: TaskStatus; priority: string; due_date: string | null;
  assignee: string | null; client: string | null;
};

const PRIORITY: Record<string, string> = {
  urgent: "bg-bad/10 text-bad",
  high: "bg-warn/10 text-warn",
};

const initials = (name: string) => name.split(/\s+/).slice(0, 2).map((s) => s[0]?.toUpperCase()).join("");

export function TaskBoard({ tasks, today }: { tasks: BoardTask[]; today: string }) {
  const [, start] = useTransition();
  const [board, move] = useOptimistic(tasks, (list, { id, status }: { id: string; status: TaskStatus }) =>
    list.map((t) => (t.id === id ? { ...t, status } : t)),
  );
  const [over, setOver] = useState<TaskStatus | null>(null);

  const drop = (status: TaskStatus, id: string) => {
    setOver(null);
    const t = board.find((x) => x.id === id);
    if (!t || t.status === status) return;
    start(async () => {
      move({ id, status });
      await setTaskStatus(id, status);
    });
  };

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {TASK_STATUSES.map((col) => {
        const items = board.filter((t) => t.status === col.value);
        return (
          <section
            key={col.value}
            aria-label={col.label}
            onDragOver={(e) => { e.preventDefault(); setOver(col.value); }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null); }}
            onDrop={(e) => { e.preventDefault(); drop(col.value, e.dataTransfer.getData("text/task")); }}
            className={`flex min-h-48 flex-col rounded-xl border bg-surface-2/60 p-3 transition-colors duration-150 ${
              over === col.value ? "border-flame-1/60 bg-flame-1/5" : "border-line"
            }`}
          >
            <header className="mb-3 flex items-center justify-between px-1">
              <h2 className="text-sm font-semibold">{col.label}</h2>
              <span className="rounded-full bg-surface px-2 py-0.5 text-xs tabular-nums text-ink-2">{items.length}</span>
            </header>
            <ul className="flex flex-1 flex-col gap-2">
              {items.map((t) => {
                const late = t.due_date && t.status !== "done" && t.due_date < today;
                const dueToday = t.due_date === today && t.status !== "done";
                return (
                  <li
                    key={t.id}
                    draggable
                    onDragStart={(e) => { e.dataTransfer.setData("text/task", t.id); e.dataTransfer.effectAllowed = "move"; }}
                    className="m-lift cursor-grab rounded-lg border border-line bg-surface p-3 active:cursor-grabbing"
                  >
                    <Link href={`/tasks/${t.id}`} className={`block text-sm font-medium hover:text-flame-1 ${t.status === "done" ? "text-ink-2 line-through decoration-ink-2/40" : ""}`}>
                      {t.title}
                    </Link>
                    {t.client && <p className="mt-0.5 truncate text-xs text-ink-2">{t.client}</p>}
                    <div className="mt-2.5 flex items-center gap-2 text-xs">
                      {PRIORITY[t.priority] && (
                        <span className={`rounded-full px-2 py-0.5 font-medium capitalize ${PRIORITY[t.priority]}`}>{t.priority}</span>
                      )}
                      {t.due_date && (
                        <span className={late ? "font-medium text-bad" : dueToday ? "font-medium text-warn" : "text-ink-2"}>
                          {late ? "Overdue · " : dueToday ? "Today · " : ""}{formatDate(t.due_date)}
                        </span>
                      )}
                      <span
                        title={t.assignee ?? "Unassigned"}
                        className={`ml-auto grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-semibold ${
                          t.assignee ? "flame-bg text-white" : "border border-dashed border-line text-ink-2"
                        }`}
                      >
                        {t.assignee ? initials(t.assignee) : "?"}
                      </span>
                    </div>
                  </li>
                );
              })}
              {!items.length && (
                <li className="grid flex-1 place-items-center rounded-lg border border-dashed border-line py-8 text-xs text-ink-2">
                  {col.value === "done" ? "Finished tasks land here" : "Drag a task here"}
                </li>
              )}
            </ul>
            {col.value !== "done" && (
              <Link href={`/tasks/new?status=${col.value}`} className="mt-2 rounded-lg px-2 py-1.5 text-left text-xs text-ink-2 hover:bg-surface hover:text-ink">
                + Add task
              </Link>
            )}
          </section>
        );
      })}
    </div>
  );
}
