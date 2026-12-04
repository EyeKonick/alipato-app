import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { getMembers } from "@/lib/server/members";
import { createClient } from "@/lib/supabase/server";
import { ClientForm, type ClientRow } from "../../client-form";

export const metadata = { title: "Edit client" };
export const instant = false;

export default async function EditClientPage({ params }: PageProps<"/clients/[id]/edit">) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: client }, members] = await Promise.all([
    supabase.from("clients").select("*").eq("id", id).maybeSingle(),
    getMembers(),
  ]);
  if (!client) notFound();
  return (
    <>
      <PageHeader title={`Edit ${client.company_name}`} />
      <ClientForm client={client as ClientRow} members={members} />
    </>
  );
}
