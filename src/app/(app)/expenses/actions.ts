"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { addMonths, todayISO } from "@/lib/dates";
import { required, text } from "@/lib/server/form-data";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string };

const EXPENSE_CATEGORIES = ["domain", "hosting", "software", "ads", "contractor", "equipment", "other"] as const;
const SUB_CATEGORIES = ["domain", "hosting", "software", "ads", "other"];
const money = (v: FormDataEntryValue | null) => Math.round(Number(v) * 100) / 100;
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);

function finish(tab?: string): never {
  revalidatePath("/expenses");
  revalidatePath("/");
  redirect(tab ? `/expenses?tab=${tab}` : "/expenses");
}

export async function saveExpense(id: string | null, _prev: FormState, fd: FormData): Promise<FormState> {
  const category = required(fd, "category");
  const row = {
    description: required(fd, "description"),
    category: (EXPENSE_CATEGORIES as readonly string[]).includes(category) ? category : "other",
    amount: money(fd.get("amount")),
    spent_on: required(fd, "spent_on"),
    client_id: text(fd, "client_id"),
    paid_by: text(fd, "paid_by"),
    receipt_url: text(fd, "receipt_url"),
  };
  if (!row.description) return { error: "Describe the expense." };
  if (!(row.amount > 0)) return { error: "Amount must be more than zero." };
  if (!isDate(row.spent_on)) return { error: "Check the date." };
  const supabase = await createClient();
  const { error } = id ? await supabase.from("expenses").update(row).eq("id", id) : await supabase.from("expenses").insert(row);
  if (error) return { error: error.message };
  finish();
}

export async function deleteExpense(id: string) {
  const supabase = await createClient();
  await supabase.from("expenses").delete().eq("id", id);
  finish();
}

export async function saveSubscription(id: string | null, _prev: FormState, fd: FormData): Promise<FormState> {
  const category = required(fd, "category");
  const row = {
    name: required(fd, "name"),
    vendor: text(fd, "vendor"),
    category: SUB_CATEGORIES.includes(category) ? category : "other",
    amount: money(fd.get("amount")),
    cycle: fd.get("cycle") === "monthly" ? "monthly" : "yearly",
    next_renewal: required(fd, "next_renewal"),
    auto_renew: fd.get("auto_renew") === "on",
    client_id: text(fd, "client_id"),
    paid_by: text(fd, "paid_by"),
    active: fd.getAll("active").includes("on"),
    notes: text(fd, "notes"),
  };
  if (!row.name) return { error: "Name the subscription." };
  if (!(row.amount > 0)) return { error: "Amount must be more than zero." };
  if (!isDate(row.next_renewal)) return { error: "Pick the next renewal date." };
  const supabase = await createClient();
  const { error } = id ? await supabase.from("subscriptions").update(row).eq("id", id) : await supabase.from("subscriptions").insert(row);
  if (error) return { error: error.message };
  finish("subscriptions");
}

/** Records the renewal as an expense and moves the next renewal date forward one cycle. */
export async function renewSubscription(id: string) {
  const supabase = await createClient();
  const { data: s } = await supabase.from("subscriptions").select("*").eq("id", id).single();
  if (!s) return;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  await supabase.from("expenses").insert({
    description: `${s.name} renewal${s.vendor ? ` (${s.vendor})` : ""}`,
    category: s.category,
    amount: s.amount,
    spent_on: todayISO(),
    subscription_id: s.id,
    client_id: s.client_id,
    project_id: s.project_id,
    paid_by: s.paid_by ?? user?.id,
  });
  await supabase.from("subscriptions").update({ next_renewal: addMonths(s.next_renewal, s.cycle === "monthly" ? 1 : 12) }).eq("id", id);
  revalidatePath("/expenses");
  revalidatePath("/");
}

export async function deleteSubscription(id: string) {
  const supabase = await createClient();
  await supabase.from("subscriptions").delete().eq("id", id);
  finish("subscriptions");
}
