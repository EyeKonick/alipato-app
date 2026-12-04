"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Section } from "@/lib/agreement-template";
import { addDays, todayISO } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatPeso } from "@/lib/format";
import { actor, notify } from "@/lib/server/notify";

export type FormState = { error?: string };

type Payload = {
  title: string; agreement_date: string; client_rep_name: string; client_rep_position: string;
  alipato_rep_name: string; alipato_rep_position: string; total_project_fee: number; monthly_retainer: number;
  payment_terms: string; retainer_start: string; grace_days: number; sections: Section[];
};

export async function saveAgreement(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  let p: Payload;
  try {
    p = JSON.parse(String(fd.get("payload")));
  } catch {
    return { error: "Could not read the form." };
  }
  if (!p.title.trim()) return { error: "Give the agreement a title." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("agreements")
    .update({
      title: p.title.trim(),
      agreement_date: p.agreement_date,
      client_rep_name: p.client_rep_name.trim() || null,
      client_rep_position: p.client_rep_position.trim() || null,
      alipato_rep_name: p.alipato_rep_name.trim() || null,
      alipato_rep_position: p.alipato_rep_position.trim() || null,
      total_project_fee: Math.max(0, Number(p.total_project_fee) || 0),
      monthly_retainer: Math.max(0, Number(p.monthly_retainer) || 0),
      payment_terms: p.payment_terms === "split_50_50" ? "split_50_50" : "full_upfront",
      retainer_start: p.retainer_start || null,
      grace_days: Math.max(0, Math.round(Number(p.grace_days) || 7)),
      sections: p.sections.filter((s) => s.heading.trim() || s.body.trim()),
    })
    .eq("id", id);
  if (error) return { error: error.message };
  revalidatePath(`/agreements/${id}`);
  redirect(`/agreements/${id}`);
}

type Supa = Awaited<ReturnType<typeof createClient>>;

async function ensureRetainer(supabase: Supa, a: { id: string; client_id: string; project_id: string | null; title: string; monthly_retainer: number; retainer_start: string | null; grace_days: number; sections: Section[] }) {
  if (!a.retainer_start || Number(a.monthly_retainer) <= 0) return;
  const { data: existing } = await supabase.from("retainers").select("id").eq("agreement_id", a.id).maybeSingle();
  if (existing) return;
  const careHeading = a.sections.find((s) => /\/month\)/.test(s.heading))?.heading.replace(/\s*\(.*\)$/, "");
  await supabase.from("retainers").insert({
    client_id: a.client_id,
    project_id: a.project_id,
    agreement_id: a.id,
    plan_name: careHeading || "Monthly retainer",
    amount: a.monthly_retainer,
    billing_day: Number(a.retainer_start.slice(8, 10)),
    start_date: a.retainer_start,
    grace_days: a.grace_days,
  });
}

/** Signing creates the project invoices (and the retainer, once the launch date is known). */
export async function markSigned(id: string) {
  const supabase = await createClient();
  const { data: a } = await supabase.from("agreements").select("*").eq("id", id).single();
  if (!a) return;
  const { count } = await supabase.from("invoices").select("id", { count: "exact", head: true }).eq("agreement_id", id).neq("kind", "retainer");

  if (!count) {
    const total = Number(a.total_project_fee);
    const base = { client_id: a.client_id, project_id: a.project_id, agreement_id: id, issue_date: a.agreement_date };
    const invoices =
      a.payment_terms === "split_50_50"
        ? [
            { ...base, kind: "down_payment", description: `${a.title} · Initial 50%`, amount: Math.round(total * 50) / 100, due_date: a.agreement_date, status: "due" },
            {
              ...base, kind: "final_payment", description: `${a.title} · Final 50% (upon deployment)`,
              amount: total - Math.round(total * 50) / 100,
              due_date: a.retainer_start ?? addDays(a.agreement_date, 30),
              status: a.retainer_start ? "due" : "draft",
            },
          ]
        : [{ ...base, kind: "setup", description: `${a.title} · Project fee`, amount: total, due_date: a.agreement_date, status: "due" }];
    if (total > 0) await supabase.from("invoices").insert(invoices);
  }
  await ensureRetainer(supabase, a);
  await supabase.from("agreements").update({ status: "signed", signed_at: new Date().toISOString() }).eq("id", id);
  if (a.quote_id) await supabase.from("quotes").update({ status: "accepted" }).eq("id", a.quote_id);
  if (a.status !== "signed") {
    const me = await actor(supabase);
    const total = Number(a.total_project_fee);
    await notify(supabase, {
      to: "team",
      actor: me.id,
      note: {
        kind: "agreement_signed",
        title: `✍️ Agreement signed: ${a.title}`,
        body: [total > 0 && `Project fee ${formatPeso(total)}`, Number(a.monthly_retainer) > 0 && `${formatPeso(Number(a.monthly_retainer))}/mo`, `by ${me.name}`].filter(Boolean).join(" · "),
        link: `/agreements/${id}`,
      },
      discord: true,
    });
  }
  await supabase.from("clients").update({ stage: "in_development", updated_at: new Date().toISOString() })
    .eq("id", a.client_id).in("stage", ["lead", "demo", "quoted", "agreed"]);
  revalidatePath(`/agreements/${id}`);
  revalidatePath("/billing");
}

/** Launch day: starts the monthly retainer and makes the final 50% payable. */
export async function setLaunch(id: string, fd: FormData) {
  const date = String(fd.get("launch_date") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
  const supabase = await createClient();
  const { data: a } = await supabase.from("agreements").update({ retainer_start: date }).eq("id", id).select("*").single();
  if (!a) return;
  if (a.status === "signed") {
    await ensureRetainer(supabase, a);
    await supabase.from("invoices").update({ due_date: date, status: "due" })
      .eq("agreement_id", id).eq("kind", "final_payment").eq("status", "draft");
  }
  if (a.project_id) await supabase.from("projects").update({ launch_date: date, status: "live" }).eq("id", a.project_id);
  const me = await actor(supabase);
  await notify(supabase, {
    to: "team",
    actor: me.id,
    note: { kind: "site_live", title: `🚀 ${a.title} launches ${formatDate(date)}`, body: "Monthly retainer billing starts from this date.", link: `/agreements/${id}` },
    discord: true,
  });
  await supabase.from("clients").update({ stage: "live", updated_at: new Date().toISOString() })
    .eq("id", a.client_id).in("stage", ["agreed", "in_development"]);
  revalidatePath(`/agreements/${id}`);
  revalidatePath("/billing");
}

export async function setAgreementStatus(id: string, fd: FormData) {
  const status = String(fd.get("status"));
  if (!["draft", "sent", "terminated"].includes(status)) return;
  const supabase = await createClient();
  await supabase.from("agreements").update({ status }).eq("id", id);
  if (status === "terminated") {
    await supabase.from("retainers").update({ active: false, end_date: todayISO() }).eq("agreement_id", id);
  }
  revalidatePath(`/agreements/${id}`);
}

export async function deleteAgreement(id: string) {
  const supabase = await createClient();
  await supabase.from("agreements").delete().eq("id", id);
  revalidatePath("/agreements");
  redirect("/agreements");
}
