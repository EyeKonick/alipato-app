import { createHash } from "node:crypto";

/** Pure helpers for the analytics collector (kept apart so they can be tested). */

export const EVENT_TYPES = ["pageview", "click", "form_submit"] as const;
export type EventType = (typeof EVENT_TYPES)[number];

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python|axios|node-fetch|go-http/i;
export const isBot = (ua: string) => !ua || BOT.test(ua);

export const bareHost = (h: string) => h.trim().toLowerCase().replace(/^www\./, "").replace(/\.$/, "");

/** "https://www.HCO.ph/" → "hco.ph"; anything else that isn't a host comes back empty. */
export function normalizeDomain(input: string) {
  const v = input.trim().toLowerCase();
  if (!v) return "";
  try {
    const host = new URL(/^https?:\/\//.test(v) ? v : `https://${v}`).hostname;
    return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) || host === "localhost" ? bareHost(host) : "";
  } catch {
    return "";
  }
}

/** The page's host must be the site's domain, one of its other hosts, or a subdomain of them. */
export function hostAllowed(host: string, allowed: string[]) {
  const h = bareHost(host);
  return allowed.map(bareHost).filter(Boolean).some((d) => h === d || h.endsWith(`.${d}`));
}

export function deviceOf(ua: string) {
  if (/ipad|tablet|kindle|silk|playbook|(android(?!.*mobile))/i.test(ua)) return "Tablet";
  if (/mobi|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua)) return "Mobile";
  return "Desktop";
}

/** Only the path: no query string or fragment (they can hold personal data). */
export function cleanPath(p: unknown) {
  if (typeof p !== "string" || !p.startsWith("/")) return "/";
  const path = p.split(/[?#]/)[0].slice(0, 200);
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

const SOURCES: [RegExp, string][] = [
  [/(^|\.)facebook\.com$|(^|\.)fb\.com$|^fb\.me$/, "Facebook"],
  [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)google\.[a-z.]+$/, "Google"],
  [/(^|\.)bing\.com$/, "Bing"],
  [/(^|\.)tiktok\.com$/, "TikTok"],
  [/(^|\.)youtube\.com$|^youtu\.be$/, "YouTube"],
  [/(^|\.)linkedin\.com$|^lnkd\.in$/, "LinkedIn"],
  [/(^|\.)t\.co$|(^|\.)x\.com$|(^|\.)twitter\.com$/, "X (Twitter)"],
  [/(^|\.)messenger\.com$/, "Messenger"],
];

/** Where the visit came from: a utm_source wins, then the referring host. Same-site referrers are dropped. */
export function sourceOf(referrer: unknown, utm: unknown, ownHost: string) {
  if (typeof utm === "string" && utm.trim()) return utm.trim().slice(0, 60);
  if (typeof referrer !== "string" || !referrer) return null;
  let host: string;
  try {
    host = bareHost(new URL(referrer).hostname).replace(/^(l|m|lm|mobile)\./, "");
  } catch {
    return null;
  }
  if (!host || host === bareHost(ownHost) || host.endsWith(`.${bareHost(ownHost)}`)) return null;
  return SOURCES.find(([re]) => re.test(host))?.[1] ?? host.slice(0, 60);
}

export function cleanLabel(l: unknown) {
  if (typeof l !== "string") return null;
  const v = l.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 60);
  return v || null;
}

/** Anonymous visitor id: rotates every day, can't be reversed or linked across days or sites. */
export function visitorHash(secret: string, day: string, siteId: string, ip: string, ua: string) {
  return createHash("sha256").update(`${secret}|${day}|${siteId}|${ip}|${ua}`).digest("hex").slice(0, 16);
}
