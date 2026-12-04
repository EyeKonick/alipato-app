import { todayISO } from "@/lib/dates";
import {
  EVENT_TYPES, cleanLabel, cleanPath, deviceOf, hostAllowed, isBot, sourceOf, visitorHash, type EventType,
} from "@/lib/server/collect";
import { createAdminClient } from "@/lib/supabase/admin";

// Receives pageviews and clicks from client sites (see /t.js). Public, so it trusts nothing:
// the site key must exist, the page's origin must be one of that site's hosts, bots are dropped,
// each address is rate-limited, and only a path, a source, a device and a country are kept.

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Max-Age": "86400",
};
const done = (status: string) => new Response(null, { status: 204, headers: { ...CORS, "x-collect": status } });

type Site = { id: string; hosts: string[] } | null;
const siteCache = new Map<string, { site: Site; at: number }>();
const hits = new Map<string, { n: number; at: number }>();
const LIMIT_PER_MINUTE = 60;

function limited(ip: string) {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.at > 60_000) {
    hits.set(ip, { n: 1, at: now });
    if (hits.size > 5000) hits.clear();
    return false;
  }
  h.n += 1;
  return h.n > LIMIT_PER_MINUTE;
}

async function findSite(key: string): Promise<Site> {
  const cached = siteCache.get(key);
  if (cached && Date.now() - cached.at < 5 * 60_000) return cached.site;
  const { data } = await createAdminClient().from("sites").select("id, domain, alt_domains").eq("site_key", key).maybeSingle();
  const site = data ? { id: data.id as string, hosts: [data.domain as string, ...((data.alt_domains as string[]) ?? [])] } : null;
  siteCache.set(key, { site, at: Date.now() });
  return site;
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function POST(request: Request) {
  const ua = request.headers.get("user-agent") ?? "";
  if (isBot(ua)) return done("bot");
  const ip = (request.headers.get("x-forwarded-for")?.split(",")[0] || request.headers.get("x-real-ip") || "0.0.0.0").trim();
  if (limited(ip)) return done("rate-limited");

  const raw = await request.text();
  if (raw.length > 2048) return done("too-large");
  let body: { k?: unknown; t?: unknown; l?: unknown; p?: unknown; r?: unknown; u?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return done("bad-json");
  }
  if (typeof body.k !== "string" || !/^[a-f0-9]{8,64}$/.test(body.k)) return done("bad-key");
  if (!EVENT_TYPES.includes(body.t as EventType)) return done("bad-type");

  const from = request.headers.get("origin") || request.headers.get("referer");
  let pageHost = "";
  try {
    pageHost = from ? new URL(from).hostname : "";
  } catch {}
  if (!pageHost) return done("no-origin");

  const site = await findSite(body.k);
  if (!site) return done("unknown-site");
  if (!hostAllowed(pageHost, site.hosts)) return done("wrong-host");

  const secret = process.env.ANALYTICS_SALT || process.env.CRON_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "alipato";
  const type = body.t as EventType;
  const { error } = await createAdminClient().from("events").insert({
    site_id: site.id,
    type,
    label: type === "pageview" ? null : cleanLabel(body.l) ?? (type === "form_submit" ? "form" : null),
    path: cleanPath(body.p),
    referrer: type === "pageview" ? sourceOf(body.r, body.u, pageHost) : null,
    device: deviceOf(ua),
    country: request.headers.get("x-vercel-ip-country") || null,
    visitor_hash: visitorHash(secret, todayISO(), site.id, ip, ua),
  });
  return done(error ? "error" : "ok");
}
