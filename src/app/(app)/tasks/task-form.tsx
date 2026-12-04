"use client";
import Link from "next/link";
import { useActionState } from "react";
import { Field, FormError, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { PRIORITIES, TASK_STATUSES } from "@/lib/types";
import { saveTask, type FormState } from "./actions";

export type TaskRow = {
  id: string; title: string; description: string | null; assignee_id: string | null; due_date: string | null;
  priority: string; status: string; client_id: string | null; project_id: string | null;
};

type Option = { id: string; name: string };

export function TaskForm({
  task, members, clients, projects, defaults = {},
}: {
  task?: TaskRow; members: Option[]; clients: { id: string; company_name: string }[];
  projects: { id: string; name: string; client_id: string }[]; defaults?: Partial<TaskRow>;
}) {
  const [state, action] = useActionState<FormState, FormData>(saveTask.bind(null, task?.id ?? null), {});
  const t = { ...defaults, ...task };
  return (
    <form action={action} className="max-w-3xl space-y-6">
      <FormError error={state.error} />
      <section className="grid gap-4 rounded-xl border border-line bg-surface p-5 sm:grid-cols-2">
        <Field label="Task *" className="sm:col-span-2">
          <Input name="title" defaultValue={t.title ?? ""} placeholder="Build the demo homepage" required autoFocus={!task} />
        </Field>
        <Field label="Details" className="sm:col-span-2">
          <Textarea name="description" defaultValue={t.description ?? ""} rows={4} placeholder="What done looks like, links, notes…" />
        </Field>
        <Field label="Assign to">
          <Select name="assignee_id" defaultValue={t.assignee_id ?? ""}>
            <option value="">Unassigned</option>
            {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </Select>
        </Field>
        <Field label="Due date"><Input type="date" name="due_date" defaultValue={t.due_date ?? ""} /></Field>
        <Field label="Priority">
          <Select name="priority" defaultValue={t.priority ?? "normal"}>
            {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </Select>
        </Field>
        {!task && (
          <Field label="Column">
            <Select name="status" defaultValue={t.status ?? "todo"}>
              {TASK_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </Select>
          </Field>
        )}
      </section>
      <section className="grid gap-4 rounded-xl border border-line bg-surface p-5 sm:grid-cols-2">
        <Field label="Client">
          <Select name="client_id" defaultValue={t.client_id ?? ""}>
            <option value="">None</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.company_name}</option>)}
          </Select>
        </Field>
        <Field label="Project">
          <Select name="project_id" defaultValue={t.project_id ?? ""}>
            <option value="">None</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>
      </section>
      <div className="flex items-center gap-3">
        <SubmitButton>{task ? "Save changes" : "Create task"}</SubmitButton>
        <Link href={task ? `/tasks/${task.id}` : "/tasks"} className="text-sm text-ink-2 hover:text-ink">Cancel</Link>
      </div>
    </form>
  );
}
