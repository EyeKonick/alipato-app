"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { normalizeDomain } from "@/lib/server/collect";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string };

function hosts(fd: FormData) {
  const domain = normalizeDomain(String(fd.get("domain") ?? ""));
  const raw = String(fd.get("alt_domains") ?? "").split(/[\s,]+/).filter(Boolean);
  const alt = [...new Set(raw.map(normalizeDomain))];
  return { domain, alt, bad: raw.length !== raw.map(normalizeDomain).filter(Boolean).length };
}

export async function saveSite(id: string | null, _prev: FormState, fd: FormData): Promise<FormState> {
  const { domain, alt, bad } = hosts(fd);
  if (!domain) return { error: "Enter the site's domain, for example hcologistics.com." };
  if (bad) return { error: "One of the other addresses isn't a domain. Separate them with commas." };
  const supabase = await createClient();
  let siteId = id;
  if (id) {
    const { error } = await supabase.from("sites").update({ domain, alt_domains: alt.filter((d) => d !== domain) }).eq("id", id);
    if (error) return { error: error.message };
  } else {
    const project_id = String(fd.get("project_id") ?? "");
    if (!project_id) return { error: "Choose the project this site belongs to." };
    const { data, error } = await supabase
      .from("sites")
      .insert({ project_id, domain, alt_domains: alt.filter((d) => d !== domain) })
      .select("id")
      .single();
    if (error) return { error: error.code === "23505" ? "That project already has tracking set up." : error.message };
    siteId = data.id;
  }
  revalidatePath("/analytics");
  redirect(`/analytics/${siteId}${id ? "" : "?setup=1"}`);
}

export async function deleteSite(id: string) {
  const supabase = await createClient();
  await supabase.from("sites").delete().eq("id", id);
  revalidatePath("/analytics");
  redirect("/analytics");
}
