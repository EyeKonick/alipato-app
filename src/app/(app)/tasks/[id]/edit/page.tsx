import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { taskFormData } from "@/lib/server/tasks";
import { createClient } from "@/lib/supabase/server";
import { TaskForm } from "../../task-form";

export const metadata = { title: "Edit task" };
export const instant = false;

export default async function EditTaskPage({ params }: PageProps<"/tasks/[id]/edit">) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: task }, data] = await Promise.all([
    supabase.from("tasks").select("id, title, description, assignee_id, due_date, priority, status, client_id, project_id").eq("id", id).maybeSingle(),
    taskFormData(),
  ]);
  if (!task) notFound();
  return (
    <>
      <PageHeader title="Edit task" subtitle={task.title} />
      <TaskForm task={task} {...data} />
    </>
  );
}
