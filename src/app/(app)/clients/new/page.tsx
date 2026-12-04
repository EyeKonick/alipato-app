import { PageHeader } from "@/components/ui";
import { getMembers } from "@/lib/server/members";
import { ClientForm } from "../client-form";

export const metadata = { title: "New client" };
export const instant = false;

export default async function NewClientPage() {
  const members = await getMembers();
  return (
    <>
      <PageHeader title="New client" />
      <ClientForm members={members} />
    </>
  );
}
