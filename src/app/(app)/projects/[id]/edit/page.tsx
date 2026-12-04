import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { getClientOptions } from "@/lib/server/lookups";
import { getMembers } from "@/lib/server/members";
import { createClient } from "@/lib/supabase/server";
import { ProjectForm, type ProjectRow } from "../../project-form";

export const metadata = { title: "Edit project" };
export const instant = false;

export default async function EditProjectPage({ params }: PageProps<"/projects/[id]/edit">) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: project }, { data: pm }, clients, members] = await Promise.all([
    supabase.from("projects").select("*").eq("id", id).maybeSingle(),
    supabase.from("project_members").select("member_id").eq("project_id", id),
    getClientOptions(),
    getMembers(),
  ]);
  if (!project) notFound();
  return (
    <>
      <PageHeader title={`Edit ${project.name}`} />
      <ProjectForm project={project as ProjectRow} clients={clients} members={members} memberIds={(pm ?? []).map((m) => m.member_id)} />
    </>
  );
}
