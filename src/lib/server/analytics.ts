import { headers } from "next/headers";
import { addDays } from "@/lib/dates";
import { appUrl } from "./notify";
import { createClient } from "@/lib/supabase/server";

export type Row = { label: string; value: number };
export type SiteStats = {
  pageviews: number; visitors: number; actions: number;
  daily: { day: string; pageviews: number; visitors: number; actions: number }[];
  pages: Row[]; referrers: Row[]; devices: Row[]; countries: Row[]; labels: Row[];
};

export const EMPTY_STATS: SiteStats = { pageviews: 0, visitors: 0, actions: 0, daily: [], pages: [], referrers: [], devices: [], countries: [], labels: [] };

/** What each tracked action is called on screen and in reports. */
export const ACTION_LABELS: Record<string, string> = {
  call: "Phone calls",
  email: "Emails",
  sms: "Text messages",
  messenger: "Messenger chats",
  whatsapp: "WhatsApp chats",
  viber: "Viber chats",
  directions: "Directions",
  form: "Form sends",
  form_submit: "Form sends",
  click: "Other clicks",
};
// Object.hasOwn: a visitor-sent label like "__proto__" or "constructor" must not pick up
// a built-in from the object's prototype.
export const actionLabel = (l: string) => String(Object.hasOwn(ACTION_LABELS, l) ? ACTION_LABELS[l] : l);

export async function siteStats(siteId: string, from: string, to: string): Promise<SiteStats> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("site_stats", { p_site: siteId, p_from: from, p_to: to });
  if (error || !data) return EMPTY_STATS;
  const s = data as SiteStats;
  return { ...s, labels: s.labels.map((r) => ({ label: actionLabel(r.label), value: r.value })) };
}

export const RANGES = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "month", label: "This month" },
  { value: "last", label: "Last month" },
] as const;

/** A range name → inclusive from/to days, plus the same-length period before it for comparison. */
export function resolveRange(range: string, today: string) {
  const monthStart = `${today.slice(0, 7)}-01`;
  let from: string, to: string;
  if (range === "month") { from = monthStart; to = today; }
  else if (range === "last") { to = addDays(monthStart, -1); from = `${to.slice(0, 7)}-01`; }
  else { const n = range === "7d" ? 7 : range === "90d" ? 90 : 30; to = today; from = addDays(today, -(n - 1)); }
  const days = Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1;
  return { from, to, prevFrom: addDays(from, -days), prevTo: addDays(from, -1), days };
}

/** The address client sites load the snippet from. */
export async function scriptUrl() {
  const fixed = appUrl("/t.js");
  if (fixed) return fixed;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}/t.js`;
}

export const snippet = (src: string, key: string) => `<script defer src="${src}" data-site="${key}"></script>`;
