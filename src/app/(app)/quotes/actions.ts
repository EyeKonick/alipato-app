"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { actor, notify } from "@/lib/server/notify";
import { defaultSections } from "@/lib/agreement-template";
import { todayISO } from "@/lib/dates";
import { QUOTE_STATUSES, quoteTotals, type LineItem } from "@/lib/types";

export type FormState = { error?: string };

type QuotePayload = {
  client_id: string;
  title: string;
  project_description: string;
  quote_date: string;
  valid_until: string;
  payment_terms: string;
  items: LineItem[];
};

type TemplatePayload = { name: string; description: string; payment_terms: string; items: LineItem[] };

function cleanItems(items: LineItem[]) {
  return items
    .filter((i) => i.title.trim())
    .map((i) => ({
      billing: i.billing === "monthly" ? "monthly" : "one_time",
      title: i.title.trim(),
      subtitle: i.subtitle.trim(),
      bullets: i.bullets.map((b) => b.trim()).filter(Boolean),
      qty: Math.max(0, Number(i.qty) || 0),
      unit_price: Math.max(0, Number(i.unit_price) || 0),
    }));
}

const terms = (t: string) => (t === "split_50_50" ? "split_50_50" : "full_upfront");

async function nextQuoteNumber(supabase: Awaited<ReturnType<typeof createClient>>, date: string) {
  const year = date.slice(0, 4);
  const { count } = await supabase.from("quotes").select("id", { count: "exact", head: true }).like("number", `Q-${year}-%`);
  return `Q-${year}-${String((count ?? 0) + 1).padStart(3, "0")}`;
}

export async function saveQuote(id: string | null, _prev: FormState, fd: FormData): Promise<FormState> {
  let p: QuotePayload;
  try {
    p = JSON.parse(String(fd.get("payload")));
  } catch {
    return { error: "Could not read the form." };
  }
  if (!p.client_id) return { error: "Choose a client." };
  if (!p.title.trim()) return { error: "Give the quote a title." };
  const items = cleanItems(p.items);
  if (!items.length) return { error: "Add at least one line item." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const row = {
    client_id: p.client_id,
    title: p.title.trim(),
    project_description: p.project_description.trim() || null,
    quote_date: p.quote_date,
    valid_until: p.valid_until || null,
    payment_terms: terms(p.payment_terms),
  };

  let quoteId = id;
  if (id) {
    const { error } = await supabase.from("quotes").update(row).eq("id", id);
    if (error) return { error: error.message };
    await supabase.from("quote_items").delete().eq("quote_id", id);
  } else {
    const number = await nextQuoteNumber(supabase, p.quote_date);
    const { data, error } = await supabase
      .from("quotes")
      .insert({ ...row, number, created_by: user?.id })
      .select("id")
      .single();
    if (error) return { error: error.message };
    quoteId = data.id;
  }
  const { error: itemsError } = await supabase
    .from("quote_items")
    .insert(items.map((i, n) => ({ ...i, quote_id: quoteId!, sort_order: n })));
  if (itemsError) return { error: itemsError.message };

  revalidatePath("/quotes");
  revalidatePath(`/clients/${p.client_id}`);
  redirect(`/quotes/${quoteId}`);
}

// Moving a quote forward also moves the client along the pipeline.
const STAGE_FOR_STATUS: Record<string, { stage: string; from: string[] }> = {
  sent: { stage: "quoted", from: ["lead", "demo"] },
  accepted: { stage: "agreed", from: ["lead", "demo", "quoted"] },
};

export async function setQuoteStatus(id: string, fd: FormData) {
  const status = String(fd.get("status"));
  if (!QUOTE_STATUSES.some((s) => s.value === status)) return;
  const supabase = await createClient();
  const { data: before } = await supabase.from("quotes").select("status").eq("id", id).maybeSingle();
  const { data: q } = await supabase.from("quotes").update({ status }).eq("id", id)
    .select("client_id, title, client:clients(company_name)").single();
  if (q && status === "accepted" && before?.status !== "accepted") {
    const me = await actor(supabase);
    const c = q.client as unknown as { company_name: string } | null;
    await notify(supabase, {
      to: "team",
      actor: me.id,
      note: { kind: "quote_accepted", title: `🎉 ${c?.company_name ?? "A client"} accepted the quote: ${q.title}`, body: `Marked by ${me.name}`, link: `/quotes/${id}` },
      discord: true,
    });
  }
  const move = STAGE_FOR_STATUS[status];
  if (q && move) {
    await supabase.from("clients").update({ stage: move.stage, updated_at: new Date().toISOString() })
      .eq("id", q.client_id).in("stage", move.from);
  }
  revalidatePath(`/quotes/${id}`);
  revalidatePath("/quotes");
  if (q) revalidatePath(`/clients/${q.client_id}`);
}

export async function duplicateQuote(id: string) {
  const supabase = await createClient();
  const { data: q } = await supabase.from("quotes").select("*, quote_items(*)").eq("id", id).single();
  if (!q) return;
  const today = new Date().toLocaleDateString("en-CA");
  const number = await nextQuoteNumber(supabase, today);
  const { data: copy } = await supabase
    .from("quotes")
    .insert({
      client_id: q.client_id, project_id: q.project_id, number, title: `${q.title} (copy)`,
      project_description: q.project_description, quote_date: today, valid_until: null,
      payment_terms: q.payment_terms, status: "draft", created_by: q.created_by,
    })
    .select("id")
    .single();
  if (!copy) return;
  const items = (q.quote_items as { billing: string; title: string; subtitle: string | null; bullets: string[]; qty: number; unit_price: number; sort_order: number }[])
    .map((i) => ({
      quote_id: copy.id, billing: i.billing, title: i.title, subtitle: i.subtitle, bullets: i.bullets,
      qty: i.qty, unit_price: i.unit_price, sort_order: i.sort_order,
    }));
  if (items.length) await supabase.from("quote_items").insert(items);
  revalidatePath("/quotes");
  redirect(`/quotes/${copy.id}/edit`);
}

export async function deleteQuote(id: string) {
  const supabase = await createClient();
  await supabase.from("quotes").delete().eq("id", id);
  revalidatePath("/quotes");
  redirect("/quotes");
}

export async function saveTemplate(id: string | null, _prev: FormState, fd: FormData): Promise<FormState> {
  let p: TemplatePayload;
  try {
    p = JSON.parse(String(fd.get("payload")));
  } catch {
    return { error: "Could not read the form." };
  }
  if (!p.name.trim()) return { error: "Give the plan a name." };
  const row = {
    name: p.name.trim(),
    description: p.description.trim() || null,
    payment_terms: terms(p.payment_terms),
    items: cleanItems(p.items),
  };
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("plan_templates").update(row).eq("id", id)
    : await supabase.from("plan_templates").insert(row);
  if (error) return { error: error.message };
  revalidatePath("/quotes/templates");
  redirect("/quotes/templates");
}

export async function deleteTemplate(id: string) {
  const supabase = await createClient();
  await supabase.from("plan_templates").delete().eq("id", id);
  revalidatePath("/quotes/templates");
  redirect("/quotes/templates");
}

export async function createAgreementFromQuote(quoteId: string) {
  const supabase = await createClient();
  const { data: q } = await supabase
    .from("quotes")
    .select("*, quote_items(*), client:clients(company_name, contact_name, contact_position)")
    .eq("id", quoteId)
    .single();
  if (!q) return;
  const existing = await supabase.from("agreements").select("id").eq("quote_id", quoteId).maybeSingle();
  if (existing.data) redirect(`/agreements/${existing.data.id}`);

  const client = q.client as { company_name: string; contact_name: string | null; contact_position: string | null };
  const items = ((q.quote_items ?? []) as { billing: string; title: string; subtitle: string | null; bullets: string[]; qty: number; unit_price: number; sort_order: number }[])
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((i) => ({
      billing: (i.billing === "monthly" ? "monthly" : "one_time") as "monthly" | "one_time",
      title: i.title, subtitle: i.subtitle ?? "", bullets: i.bullets ?? [], qty: Number(i.qty), unit_price: Number(i.unit_price),
    }));
  const totals = quoteTotals(items, q.payment_terms);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: me } = await supabase.from("profiles").select("full_name").eq("id", user!.id).single();

  const { data: a, error } = await supabase
    .from("agreements")
    .insert({
      quote_id: quoteId,
      client_id: q.client_id,
      project_id: q.project_id,
      title: q.title,
      agreement_date: todayISO(),
      client_rep_name: client.contact_name,
      client_rep_position: client.contact_position,
      alipato_rep_name: me?.full_name || null,
      alipato_rep_position: "Founder",
      sections: defaultSections({ clientName: client.company_name, items, paymentTerms: q.payment_terms }),
      total_project_fee: totals.oneTime,
      monthly_retainer: totals.monthly,
      payment_terms: q.payment_terms,
    })
    .select("id")
    .single();
  if (error || !a) throw new Error(error?.message ?? "Could not create the agreement");
  revalidatePath("/agreements");
  redirect(`/agreements/${a.id}/edit`);
}
