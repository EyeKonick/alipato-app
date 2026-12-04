"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { required, text } from "@/lib/server/form-data";
import { STAGES } from "@/lib/types";

export type FormState = { error?: string };

function readClient(fd: FormData) {
  const stage = required(fd, "stage");
  return {
    company_name: required(fd, "company_name"),
    industry: text(fd, "industry"),
    contact_name: text(fd, "contact_name"),
    contact_position: text(fd, "contact_position"),
    phone: text(fd, "phone"),
    email: text(fd, "email"),
    facebook: text(fd, "facebook"),
    address: text(fd, "address"),
    lead_source: text(fd, "lead_source"),
    stage: STAGES.some((s) => s.value === stage) ? stage : "lead",
    owner_id: text(fd, "owner_id"),
    notes: text(fd, "notes"),
  };
}

export async function saveClient(id: string | null, _prev: FormState, fd: FormData): Promise<FormState> {
  const row = readClient(fd);
  if (!row.company_name) return { error: "Company name is required." };
  const supabase = await createClient();
  let clientId = id;
  if (id) {
    const { error } = await supabase.from("clients").update({ ...row, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) return { error: error.message };
  } else {
    const { data, error } = await supabase.from("clients").insert(row).select("id").single();
    if (error) return { error: error.message };
    clientId = data.id;
  }
  revalidatePath("/clients");
  redirect(`/clients/${clientId}`);
}

export async function setClientStage(id: string, fd: FormData) {
  const stage = required(fd, "stage");
  if (!STAGES.some((s) => s.value === stage)) return;
  const supabase = await createClient();
  await supabase.from("clients").update({ stage, updated_at: new Date().toISOString() }).eq("id", id);
  revalidatePath(`/clients/${id}`);
  revalidatePath("/clients");
}

export async function deleteClient(id: string) {
  const supabase = await createClient();
  await supabase.from("clients").delete().eq("id", id);
  revalidatePath("/clients");
  redirect("/clients");
}
