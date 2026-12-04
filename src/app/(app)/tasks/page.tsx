import Link from "next/link";
import { io } from "next/cache";
import { Plus } from "lucide-react";
import { ButtonLink, PageHeader } from "@/components/ui";
import { addDays, todayISO } from "@/lib/dates";
import { getMembers } from "@/lib/server/members";
import { createClient } from "@/lib/supabase/server";
import { TaskBoard, type BoardTask } from "./task-board";

export const metadata = { title: "Tasks" };
export const instant = false;

export default async function TasksPage({ searchParams }: PageProps<"/tasks">) {
  const { who } = await searchParams;
  await io();
  const today = todayISO();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const members = await getMembers();
  const filter = typeof who === "string" ? who : "all";
  const assignee = filter === "me" ? user!.id : members.some((m) => m.id === filter) ? filter : null;

  let q = supabase
    .from("tasks")
    .select("id, title, status, priority, due_date, completed_at, assignee:profiles!tasks_assignee_id_fkey(full_name, email), client:clients(company_name)")
    .or(`status.neq.done,completed_at.gte.${addDays(today, -14)}`)
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (assignee) q = q.eq("assignee_id", assignee);
  const { data } = await q;

  const tasks: BoardTask[] = (data ?? []).map((t) => {
    const a = t.assignee as unknown as { full_name: string; email: string } | null;
    const c = t.client as unknown as { company_name: string } | null;
    return {
      id: t.id, title: t.title, status: t.status, priority: t.priority, due_date: t.due_date,
      assignee: a ? a.full_name || a.email.split("@")[0] : null, client: c?.company_name ?? null,
    };
  });

  const pills = [{ id: "all", name: "Everyone" }, { id: "me", name: "Mine" }, ...members.filter((m) => m.id !== user!.id)];
  return (
    <>
      <PageHeader
        title="Tasks"
        subtitle="Drag a card between columns, or open it to comment. Done tasks stay here for 14 days."
        action={<ButtonLink href="/tasks/new"><Plus className="h-4 w-4" /> New task</ButtonLink>}
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {pills.map((p) => (
          <Link key={p.id} href={p.id === "all" ? "/tasks" : `/tasks?who=${p.id}`}
            className={`rounded-full px-3 py-1 text-xs ${filter === p.id ? "bg-ink text-white" : "border border-line bg-surface text-ink-2 hover:text-ink"}`}>
            {p.name}
          </Link>
        ))}
      </div>
      <TaskBoard key={filter} tasks={tasks} today={today} />
    </>
  );
}
