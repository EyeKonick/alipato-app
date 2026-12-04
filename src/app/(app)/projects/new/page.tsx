import { PageHeader } from "@/components/ui";
import { getClientOptions } from "@/lib/server/lookups";
import { getMembers } from "@/lib/server/members";
import { ProjectForm } from "../project-form";

export const metadata = { title: "New project" };
export const instant = false;

export default async function NewProjectPage({ searchParams }: PageProps<"/projects/new">) {
  const { client } = await searchParams;
  const [clients, members] = await Promise.all([getClientOptions(), getMembers()]);
  return (
    <>
      <PageHeader title="New project" subtitle="A demo you're showing a prospect, or a paid site you're building." />
      <ProjectForm clients={clients} members={members} defaultClient={typeof client === "string" ? client : undefined} />
    </>
  );
}
