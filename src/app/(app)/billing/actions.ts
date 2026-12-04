"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { addMonths, billingDate, todayISO } from "@/lib/dates";
import { required, text } from "@/lib/server/form-data";
import { settleInvoice } from "@/lib/server/billing";
import { createClient } from "@/lib/supabase/server";
import { formatPeso } from "@/lib/format";
import { actor, notify } from "@/lib/server/notify";
import { METHOD_OPTIONS } from "@/lib/types";

export type FormState = { error?: string };

const METHODS = ["gcash", "maya", "bank", "cash", "other"];
const money = (v: FormDataEntryValue | null) => Math.round(Number(v) * 100) / 100;
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);

function done(path = "/billing") {
  revalidatePath("/billing");
  revalidatePath("/");
  redirect(path);
}

export async function createInvoice(_prev: FormState, fd: FormData): Promise<FormState> {
  const row = {
    client_id: required(fd, "client_id"),
    project_id: text(fd, "project_id"),
    kind: ["setup", "down_payment", "final_payment", "retainer", "other"].includes(required(fd, "kind")) ? required(fd, "kind") : "other",
    description: required(fd, "description"),
    amount: money(fd.get("amount")),
    issue_date: required(fd, "issue_date"),
    due_date: required(fd, "due_date"),
    status: "due",
  };
  if (!row.client_id) return { error: "Choose a client." };
  if (!row.description) return { error: "Add a description." };
  if (!(row.amount > 0)) return { error: "Amount must be more than zero." };
  if (!isDate(row.due_date) || !isDate(row.issue_date)) return { error: "Check the dates." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("invoices").insert(row).select("id").single();
  if (error) return { error: error.message };
  done(`/billing/invoices/${data.id}`);
  return {};
}

export async function recordPayment(invoiceId: string | null, _prev: FormState, fd: FormData): Promise<FormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  let clientId = text(fd, "client_id");
  if (invoiceId) {
    const { data: inv } = await supabase.from("invoices").select("client_id").eq("id", invoiceId).single();
    clientId = inv?.client_id ?? clientId;
  }
  const method = required(fd, "method");
  const row = {
    invoice_id: invoiceId,
    client_id: clientId,
    amount: money(fd.get("amount")),
    paid_on: required(fd, "paid_on"),
    method: METHODS.includes(method) ? method : "other",
    reference: text(fd, "reference"),
    notes: text(fd, "notes"),
    received_by: text(fd, "received_by") ?? user?.id,
  };
  if (!(row.amount > 0)) return { error: "Amount must be more than zero." };
  if (!isDate(row.paid_on)) return { error: "Check the payment date." };
  if (!invoiceId && !row.notes && !row.client_id) return { error: "Say what this income is for (client or note)." };
  const { error } = await supabase.from("payments").insert(row);
  if (error) return { error: error.message };
  const [me, client] = await Promise.all([
    actor(supabase),
    row.client_id ? supabase.from("clients").select("company_name").eq("id", row.client_id).maybeSingle() : null,
  ]);
  const from = client?.data?.company_name;
  const how = METHOD_OPTIONS.find(([v]) => v === row.method)?.[1] ?? row.method;
  await notify(supabase, {
    to: "team",
    actor: me.id,
    note: {
      kind: "payment_received",
      title: `💰 ${formatPeso(row.amount)} received${from ? ` from ${from}` : ""}`,
      body: `${how} · recorded by ${me.name}${row.notes ? ` · ${row.notes}` : ""}`,
      link: invoiceId ? `/billing/invoices/${invoiceId}` : "/billing?tab=payments",
    },
    discord: true,
  });
  if (invoiceId) {
    await settleInvoice(supabase, invoiceId);
    revalidatePath(`/billing/invoices/${invoiceId}`);
    done(`/billing/invoices/${invoiceId}`);
  }
  done("/billing?tab=payments");
  return {};
}

export async function deletePayment(paymentId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("payments").delete().eq("id", paymentId).select("invoice_id").single();
  if (data?.invoice_id) {
    await settleInvoice(supabase, data.invoice_id);
    revalidatePath(`/billing/invoices/${data.invoice_id}`);
  }
  revalidatePath("/billing");
  revalidatePath("/");
}

export async function updateInvoice(id: string, fd: FormData) {
  const supabase = await createClient();
  const patch: Record<string, unknown> = {};
  const due = String(fd.get("due_date") ?? "");
  if (isDate(due)) patch.due_date = due;
  const amount = money(fd.get("amount"));
  if (amount > 0) patch.amount = amount;
  const status = String(fd.get("status") ?? "");
  if (["due", "void", "draft"].includes(status)) patch.status = status;
  await supabase.from("invoices").update(patch).eq("id", id);
  if (patch.status !== "void" && patch.status !== "draft") await settleInvoice(supabase, id);
  revalidatePath(`/billing/invoices/${id}`);
  revalidatePath("/billing");
}

export async function deleteInvoice(id: string) {
  const supabase = await createClient();
  await supabase.from("invoices").delete().eq("id", id);
  done();
}

export async function createRetainer(_prev: FormState, fd: FormData): Promise<FormState> {
  const start = required(fd, "start_date");
  const row = {
    client_id: required(fd, "client_id"),
    project_id: text(fd, "project_id"),
    plan_name: required(fd, "plan_name"),
    amount: money(fd.get("amount")),
    start_date: start,
    billing_day: Number(start.slice(8, 10)),
    grace_days: Math.max(0, Math.round(Number(fd.get("grace_days") ?? 7))),
    notes: text(fd, "notes"),
  };
  if (!row.client_id) return { error: "Choose a client." };
  if (!row.plan_name) return { error: "Name the plan." };
  if (!(row.amount > 0)) return { error: "Amount must be more than zero." };
  if (!isDate(start)) return { error: "Pick the first billing date." };
  const supabase = await createClient();
  const { error } = await supabase.from("retainers").insert(row);
  if (error) return { error: error.message };
  done("/billing?tab=retainers");
  return {};
}

export async function toggleRetainer(id: string, active: boolean) {
  const supabase = await createClient();
  const today = todayISO();
  if (active) {
    // Resume from the next billing date so the paused months are not billed.
    const { data: r } = await supabase.from("retainers").select("billing_day").eq("id", id).single();
    if (!r) return;
    let next = billingDate(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1, r.billing_day);
    if (next < today) next = addMonths(next, 1, r.billing_day);
    await supabase.from("retainers").update({ active: true, end_date: null, start_date: next }).eq("id", id);
  } else {
    await supabase.from("retainers").update({ active: false, end_date: today }).eq("id", id);
  }
  revalidatePath("/billing");
  revalidatePath("/");
}
