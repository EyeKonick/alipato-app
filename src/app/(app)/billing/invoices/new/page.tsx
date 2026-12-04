import { PageHeader } from "@/components/ui";
import { todayISO } from "@/lib/dates";
import { getClientOptions } from "@/lib/server/lookups";
import { InvoiceForm } from "../../forms";

export const metadata = { title: "New invoice" };
export const instant = false;

export default async function NewInvoicePage({ searchParams }: PageProps<"/billing/invoices/new">) {
  const { client } = await searchParams;
  const clients = await getClientOptions();
  return (
    <>
      <PageHeader title="New invoice" subtitle="For add-ons or extra work. Agreements and retainers create their own invoices." />
      <InvoiceForm clients={clients} today={todayISO()} defaultClient={typeof client === "string" ? client : undefined} />
    </>
  );
}
