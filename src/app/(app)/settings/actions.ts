"use server";
import { revalidatePath } from "next/cache";
import { required, text } from "@/lib/server/form-data";
import { actor, isDiscordWebhook, postDiscord } from "@/lib/server/notify";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string; ok?: string };

export async function saveCompany(_prev: FormState, fd: FormData): Promise<FormState> {
  const row = {
    company_name: required(fd, "company_name"),
    company_email: text(fd, "company_email"),
    company_phone: text(fd, "company_phone"),
    company_website: text(fd, "company_website"),
    updated_at: new Date().toISOString(),
  };
  if (!row.company_name) return { error: "Company name is required." };
  const supabase = await createClient();
  const { error } = await supabase.from("app_settings").update(row).eq("id", 1);
  if (error) return { error: error.message };
  revalidatePath("/settings");
  return { ok: "Company details saved. New PDFs use them." };
}

export async function saveDiscord(_prev: FormState, fd: FormData): Promise<FormState> {
  const url = text(fd, "discord_webhook_url");
  if (url && !isDiscordWebhook(url)) return { error: "That isn’t a Discord webhook address. It starts with https://discord.com/api/webhooks/" };
  const supabase = await createClient();
  const { error } = await supabase.from("app_settings").update({ discord_webhook_url: url, updated_at: new Date().toISOString() }).eq("id", 1);
  if (error) return { error: error.message };
  revalidatePath("/settings");
  if (!url) return { ok: "Discord alerts are off." };
  const me = await actor(supabase);
  const res = await postDiscord(supabase, { title: "✅ Alipato Ops is connected", description: `Alerts for tasks, payments and reminders will appear in this channel. Set up by ${me.name}.` }, url);
  return res.ok ? { ok: "Saved. A test message was sent to your Discord channel." } : { error: `Saved, but the test message failed: ${res.reason}` };
}

export async function saveProfile(_prev: FormState, fd: FormData): Promise<FormState> {
  const full_name = required(fd, "full_name");
  if (!full_name) return { error: "Enter your name." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase.from("profiles").update({ full_name }).eq("id", user!.id);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: "Your name is updated." };
}
