import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { getClientOptions } from "@/lib/server/lookups";
import { getQuote, getTemplates } from "@/lib/server/quotes";
import { QuoteEditor } from "../../quote-editor";

export const metadata = { title: "Edit quote" };
export const instant = false;

export default async function EditQuotePage({ params }: PageProps<"/quotes/[id]/edit">) {
  const { id } = await params;
  const [q, clients, templates] = await Promise.all([getQuote(id), getClientOptions(), getTemplates()]);
  if (!q) notFound();
  return (
    <>
      <PageHeader title={`Edit ${q.number}`} subtitle={q.client.company_name} />
      <QuoteEditor
        clients={clients}
        templates={templates}
        initial={{
          id, client_id: q.client_id, title: q.title, project_description: q.project_description ?? "",
          quote_date: q.quote_date, valid_until: q.valid_until ?? "", payment_terms: q.payment_terms, items: q.items,
        }}
      />
    </>
  );
}
