import { createClient } from "@/lib/supabase/server";
import type { LineItem } from "@/lib/types";

type DbItem = { billing: string; title: string; subtitle: string | null; bullets: string[] | null; qty: number | string; unit_price: number | string; sort_order?: number };

export const toLineItem = (i: DbItem): LineItem => ({
  billing: i.billing === "monthly" ? "monthly" : "one_time",
  title: i.title,
  subtitle: i.subtitle ?? "",
  bullets: i.bullets ?? [],
  qty: Number(i.qty ?? 1),
  unit_price: Number(i.unit_price ?? 0),
});

export async function getTemplates() {
  const supabase = await createClient();
  const { data } = await supabase.from("plan_templates").select("*").order("sort_order").order("name");
  return (data ?? []).map((t) => ({
    id: t.id as string,
    name: t.name as string,
    description: (t.description as string | null) ?? "",
    payment_terms: t.payment_terms as string,
    items: ((t.items ?? []) as DbItem[]).map(toLineItem),
  }));
}

export type QuoteRecord = {
  id: string; number: string; title: string; client_id: string; project_description: string | null;
  quote_date: string; valid_until: string | null; payment_terms: string; status: string;
  items: LineItem[];
  client: { id: string; company_name: string; contact_name: string | null; contact_position: string | null };
};

export async function getQuote(id: string): Promise<QuoteRecord | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("quotes")
    .select("*, quote_items(*), client:clients(id, company_name, contact_name, contact_position)")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const items = ((data.quote_items ?? []) as (DbItem & { sort_order: number })[])
    .sort((a, b) => a.sort_order - b.sort_order)
    .map(toLineItem);
  return {
    ...data,
    items,
    client: data.client as { id: string; company_name: string; contact_name: string | null; contact_position: string | null },
  };
}
