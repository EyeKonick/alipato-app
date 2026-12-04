// Calendar dates as YYYY-MM-DD strings in Philippine time, so "today" matches the team's day.
const TZ = "Asia/Manila";

export function todayISO(now = new Date()) {
  return now.toLocaleDateString("en-CA", { timeZone: TZ });
}

export function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();

/** The billing date in a given month: the billing day, or the month's last day if shorter. */
export function billingDate(year: number, month0: number, billingDay: number) {
  const day = Math.min(billingDay, daysInMonth(year, month0));
  return `${year}-${String(month0 + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Every billing date from start (inclusive) up to and including `until`. */
export function billingDatesBetween(start: string, until: string, billingDay: number) {
  const out: string[] = [];
  let y = Number(start.slice(0, 4));
  let m = Number(start.slice(5, 7)) - 1;
  for (let guard = 0; guard < 240; guard++) {
    const d = billingDate(y, m, billingDay);
    if (d > until) break;
    if (d >= start) out.push(d);
    m++;
    if (m === 12) { m = 0; y++; }
  }
  return out;
}

export function addMonths(iso: string, months: number, anchorDay = Number(iso.slice(8, 10))) {
  let y = Number(iso.slice(0, 4));
  let m = Number(iso.slice(5, 7)) - 1 + months;
  y += Math.floor(m / 12);
  m = ((m % 12) + 12) % 12;
  return billingDate(y, m, anchorDay);
}
