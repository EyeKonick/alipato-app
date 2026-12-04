import { io } from "next/cache";
import { PageHeader } from "@/components/ui";
import { getClientOptions } from "@/lib/server/lookups";
import { getTemplates } from "@/lib/server/quotes";
import { QuoteEditor } from "../quote-editor";
import { blankItem } from "@/lib/types";

export const metadata = { title: "New quote" };
export const instant = false;

const iso = (d: Date) => d.toLocaleDateString("en-CA");
function defaultDates() {
  const now = new Date();
  return { today: iso(now), in30: iso(new Date(now.getTime() + 30 * 864e5)) };
}

export default async function NewQuotePage({ searchParams }: PageProps<"/quotes/new">) {
  const { client } = await searchParams;
  const [clients, templates] = await Promise.all([getClientOptions(), getTemplates()]);
  await io(); // default dates are per request
  const { today, in30 } = defaultDates();
  return (
    <>
      <PageHeader title="New quote" />
      <QuoteEditor
        clients={clients}
        templates={templates}
        initial={{
          client_id: typeof client === "string" ? client : "",
          title: "", project_description: "", quote_date: today, valid_until: in30,
          payment_terms: "full_upfront", items: [blankItem()],
        }}
      />
    </>
  );
}
