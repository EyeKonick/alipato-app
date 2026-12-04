import { PageHeader } from "@/components/ui";
import { taskFormData } from "@/lib/server/tasks";
import { TaskForm } from "../task-form";

export const metadata = { title: "New task" };
export const instant = false;

export default async function NewTaskPage({ searchParams }: PageProps<"/tasks/new">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : null);
  const data = await taskFormData();
  return (
    <>
      <PageHeader title="New task" subtitle="The person you assign gets a bell notification, and the team sees it in Discord." />
      <TaskForm {...data} defaults={{ client_id: one(sp.client), project_id: one(sp.project), status: one(sp.status) ?? "todo" }} />
    </>
  );
}
