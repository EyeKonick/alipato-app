import { PageHeader } from "@/components/ui";
import { todayISO } from "@/lib/dates";
import { getClientOptions } from "@/lib/server/lookups";
import { RetainerForm } from "../../forms";

export const metadata = { title: "New retainer" };
export const instant = false;

export default async function NewRetainerPage() {
  const clients = await getClientOptions();
  return (
    <>
      <PageHeader title="New retainer" />
      <RetainerForm clients={clients} today={todayISO()} />
    </>
  );
}
