import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type Note = { kind: string; title: string; body?: string | null; link?: string | null };

const BRAND = 0xe0157f;

/** The app's public address, for links in Discord messages (APP_URL, else Vercel's production URL). */
export function appUrl(path = "") {
  const base =
    process.env.APP_URL?.replace(/\/$/, "") ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
  return base ? `${base}${path}` : null;
}

/** Only real Discord webhook addresses are ever called. */
export function isDiscordWebhook(url: string) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && ["discord.com", "discordapp.com", "ptb.discord.com", "canary.discord.com"].includes(u.hostname)
      && u.pathname.startsWith("/api/webhooks/");
  } catch {
    return false;
  }
}

async function webhookUrl(supabase: SupabaseClient) {
  const { data } = await supabase.from("app_settings").select("discord_webhook_url").eq("id", 1).maybeSingle();
  // The settings row always exists, so no row means the caller is not an active team member
  // (row-level security hid it). They must not reach the channel through the env fallback.
  if (!data) return null;
  const url = data.discord_webhook_url || process.env.DISCORD_WEBHOOK_URL || "";
  return isDiscordWebhook(url) ? url : null;
}

/** Posts one message to the team's Discord channel. Never throws: a chat alert must not break a save. */
export async function postDiscord(
  supabase: SupabaseClient,
  msg: { title: string; description?: string | null; link?: string | null; lines?: string[] },
  override?: string,
) {
  const url = override ?? (await webhookUrl(supabase));
  if (!url) return { ok: false, reason: "No Discord webhook is set." };
  const link = msg.link ? appUrl(msg.link) : null;
  const description = [msg.description, ...(msg.lines ?? [])].filter(Boolean).join("\n").slice(0, 4000);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        username: "Alipato Ops",
        allowed_mentions: { parse: [] },
        embeds: [{ title: msg.title.slice(0, 256), description: description || undefined, url: link ?? undefined, color: BRAND }],
      }),
      signal: AbortSignal.timeout(5000),
    });
    return res.ok ? { ok: true } : { ok: false, reason: `Discord answered ${res.status}.` };
  } catch {
    return { ok: false, reason: "Discord could not be reached." };
  }
}

export async function teamIds(supabase: SupabaseClient) {
  const { data } = await supabase.from("profiles").select("id").eq("active", true);
  return (data ?? []).map((p) => p.id as string);
}

/**
 * Bell notifications for team members, from a signed-in action. The actor is left out:
 * nobody is told about what they just did themselves.
 */
export async function notify(
  supabase: SupabaseClient,
  opts: { to: string[] | "team"; actor?: string | null; note: Note; discord?: boolean },
) {
  const all = opts.to === "team" ? await teamIds(supabase) : opts.to;
  const recipients = [...new Set(all.filter((id) => id && id !== opts.actor))];
  if (recipients.length) {
    // No .select(): rows for other people are not readable by the actor (RLS).
    await supabase.from("notifications").insert(recipients.map((recipient_id) => ({ recipient_id, ...opts.note })));
  }
  if (opts.discord) await postDiscord(supabase, { title: opts.note.title, description: opts.note.body, link: opts.note.link });
}

/** Cron reminders: sent once per person per key. Returns how many new rows were made. */
export async function notifyOnce(admin: SupabaseClient, recipients: string[], note: Note & { dedupeKey: string }) {
  const { dedupeKey, ...rest } = note;
  const rows = [...new Set(recipients)].filter(Boolean).map((recipient_id) => ({ recipient_id, dedupe_key: dedupeKey, ...rest }));
  if (!rows.length) return 0;
  const { data } = await admin
    .from("notifications")
    .upsert(rows, { onConflict: "recipient_id,dedupe_key", ignoreDuplicates: true })
    .select("id");
  return data?.length ?? 0;
}

/** Display name for a profile row. */
export const personName = (p: { full_name?: string | null; email?: string | null } | null | undefined) =>
  p ? p.full_name || p.email?.split("@")[0] || "Someone" : "Someone";

/** The signed-in person, for "who did it" lines. */
export async function actor(supabase: SupabaseClient) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { id: null, name: "Someone" };
  const { data } = await supabase.from("profiles").select("full_name, email").eq("id", user.id).maybeSingle();
  return { id: user.id, name: personName(data ?? { email: user.email }) };
}
