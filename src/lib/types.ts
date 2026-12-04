export const STAGES = [
  { value: "lead", label: "Lead" },
  { value: "demo", label: "Demo built" },
  { value: "quoted", label: "Quoted" },
  { value: "agreed", label: "Agreed" },
  { value: "in_development", label: "In development" },
  { value: "live", label: "Live" },
  { value: "paused", label: "Paused" },
  { value: "cancelled", label: "Cancelled" },
] as const;
export type Stage = (typeof STAGES)[number]["value"];
export const stageLabel = (s: string) => STAGES.find((x) => x.value === s)?.label ?? s;

export const PROJECT_STATUSES = [
  { value: "planning", label: "Planning" },
  { value: "building", label: "Building" },
  { value: "review", label: "Client review" },
  { value: "live", label: "Live" },
  { value: "paused", label: "Paused" },
  { value: "archived", label: "Archived" },
] as const;
export const projectStatusLabel = (s: string) => PROJECT_STATUSES.find((x) => x.value === s)?.label ?? s;

export const QUOTE_STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Sent" },
  { value: "accepted", label: "Accepted" },
  { value: "declined", label: "Declined" },
  { value: "expired", label: "Expired" },
] as const;
export const quoteStatusLabel = (s: string) => QUOTE_STATUSES.find((x) => x.value === s)?.label ?? s;

export const PAYMENT_TERMS = [
  { value: "full_upfront", label: "100% upon approval" },
  { value: "split_50_50", label: "50% down, 50% on deployment" },
] as const;

export type Billing = "one_time" | "monthly";

export type LineItem = {
  billing: Billing;
  title: string;
  subtitle: string;
  bullets: string[];
  qty: number;
  unit_price: number;
};

export const blankItem = (billing: Billing = "one_time"): LineItem => ({
  billing, title: "", subtitle: "", bullets: [], qty: 1, unit_price: 0,
});

export function quoteTotals(items: Pick<LineItem, "billing" | "qty" | "unit_price">[], terms: string) {
  const oneTime = items.filter((i) => i.billing === "one_time").reduce((t, i) => t + i.qty * i.unit_price, 0);
  const monthly = items.filter((i) => i.billing === "monthly").reduce((t, i) => t + i.qty * i.unit_price, 0);
  const dueNow = terms === "split_50_50" ? Math.round(oneTime * 50) / 100 : oneTime;
  return { oneTime, monthly, dueNow, final: oneTime - dueNow };
}

export const CATEGORY_LABELS: Record<string, string> = {
  domain: "Domain", hosting: "Hosting", software: "Software / tools", ads: "Ads", contractor: "Contractor", equipment: "Equipment", other: "Other",
};

export const METHOD_OPTIONS = [
  ["gcash", "GCash"], ["maya", "Maya"], ["bank", "Bank transfer"], ["cash", "Cash"], ["other", "Other"],
] as const;

export const TASK_STATUSES = [
  { value: "todo", label: "To do" },
  { value: "doing", label: "Doing" },
  { value: "done", label: "Done" },
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number]["value"];

export const PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
] as const;
