import Link from "next/link";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { Pencil } from "lucide-react";
import { ConfirmButton } from "@/components/form";
import { ButtonLink, Card, PageHeader } from "@/components/ui";
import { todayISO } from "@/lib/dates";
import { formatDate } from "@/lib/format";
import { personName } from "@/lib/server/notify";
import { createClient } from "@/lib/supabase/server";
import { PRIORITIES, TASK_STATUSES } from "@/lib/types";
import { deleteComment, deleteTask, setTaskStatusForm } from "../actions";
import { CommentForm } from "./comments";

export const instant = false;

type Person = { full_name: string; email: string } | null;

export default async function TaskPage({ params }: PageProps<"/tasks/[id]">) {
  const { id } = await params;
  await io();
  const today = todayISO();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const [{ data: t }, { data: comments }] = await Promise.all([
    supabase
      .from("tasks")
      .select(`*, assignee:profiles!tasks_assignee_id_fkey(full_name, email), creator:profiles!tasks_created_by_fkey(full_name, email),
        client:clients(id, company_name), project:projects(id, name)`)
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("task_comments")
      .select("id, body, created_at, author_id, author:profiles(full_name, email)")
      .eq("task_id", id)
      .order("created_at"),
  ]);
  if (!t) notFound();
  const client = t.client as { id: string; company_name: string } | null;
  const project = t.project as { id: string; name: string } | null;
  const late = t.due_date && t.status !== "done" && t.due_date < today;
  const when = (iso: string) =>
    new Date(iso).toLocaleString("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

  const rows: [string, React.ReactNode][] = [
    ["Assigned to", t.assignee ? personName(t.assignee as Person) : "Unassigned"],
    ["Due", t.due_date ? <span className={late ? "font-medium text-bad" : ""}>{formatDate(t.due_date)}{late && " · overdue"}</span> : "—"],
    ["Priority", PRIORITIES.find((p) => p.value === t.priority)?.label ?? t.priority],
    ["Client", client ? <Link href={`/clients/${client.id}`} className="hover:text-flame-1">{client.company_name}</Link> : "—"],
    ["Project", project ? <Link href={`/projects/${project.id}`} className="hover:text-flame-1">{project.name}</Link> : "—"],
    ["Created by", `${personName(t.creator as Person)} · ${when(t.created_at)}`],
  ];

  return (
    <>
      <PageHeader
        title={t.title}
        subtitle={TASK_STATUSES.find((s) => s.value === t.status)?.label}
        action={<ButtonLink variant="ghost" href={`/tasks/${id}/edit`}><Pencil className="h-4 w-4" /> Edit</ButtonLink>}
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card title="Details">
            {t.description ? <p className="whitespace-pre-wrap text-sm leading-relaxed">{t.description}</p> : <p className="text-sm text-ink-2">No details yet.</p>}
          </Card>
          <Card title={`Comments${comments?.length ? ` (${comments.length})` : ""}`}>
            {comments?.length ? (
              <ul className="mb-5 space-y-4">
                {comments.map((c) => (
                  <li key={c.id} className="text-sm">
                    <div className="flex items-baseline gap-2">
                      <span className="font-medium">{personName(c.author as unknown as Person)}</span>
                      <span className="text-xs text-ink-2">{when(c.created_at)}</span>
                      {c.author_id === user!.id && (
                        <form action={deleteComment.bind(null, c.id, id)} className="ml-auto">
                          <ConfirmButton message="Delete this comment?" className="text-xs text-ink-2 hover:text-bad">Delete</ConfirmButton>
                        </form>
                      )}
                    </div>
                    <p className="mt-1 whitespace-pre-wrap leading-relaxed">{c.body}</p>
                  </li>
                ))}
              </ul>
            ) : <p className="mb-4 text-sm text-ink-2">No comments yet.</p>}
            <CommentForm taskId={id} />
          </Card>
        </div>
        <div className="space-y-4">
          <Card title="Status">
            <form action={setTaskStatusForm.bind(null, id)} className="grid grid-cols-3 gap-1 rounded-lg bg-surface-2 p-1">
              {TASK_STATUSES.map((s) => (
                <button key={s.value} name="status" value={s.value} aria-pressed={t.status === s.value}
                  className={`rounded-md px-2 py-2 text-sm ${t.status === s.value ? "bg-surface font-medium shadow-sm" : "text-ink-2 hover:text-ink"}`}>
                  {s.label}
                </button>
              ))}
            </form>
            {t.completed_at && <p className="mt-2 text-xs text-ink-2">Finished {when(t.completed_at)}</p>}
          </Card>
          <Card>
            <dl className="space-y-2.5 text-sm">
              {rows.map(([k, v]) => (
                <div key={k} className="grid grid-cols-5 gap-2">
                  <dt className="col-span-2 text-ink-2">{k}</dt>
                  <dd className="col-span-3 break-words">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <form action={deleteTask.bind(null, id)}>
            <ConfirmButton message={`Delete task “${t.title}”?`}>Delete task</ConfirmButton>
          </form>
        </div>
      </div>
    </>
  );
}
