import { formatPeso } from "./format";
import { quoteTotals, type LineItem } from "./types";

export type Section = { heading: string; body: string };

/**
 * Default agreement wording, adapted from Alipato's service agreement. Text wrapped in
 * **double asterisks** prints bold. Every section can be edited per agreement.
 */
export function defaultSections(opts: { clientName: string; items: LineItem[]; paymentTerms: string; graceDays?: number }): Section[] {
  const { clientName, items, paymentTerms } = opts;
  const grace = opts.graceDays ?? 7;
  const t = quoteTotals(items, paymentTerms);
  const split = paymentTerms === "split_50_50";
  const oneTimeItems = items.filter((i) => i.billing === "one_time");
  const care = items.filter((i) => i.billing === "monthly");
  const careName = care[0]?.title ?? "Monthly Care";

  const scope = oneTimeItems
    .map((i) => `**${i.title} (${formatPeso(i.qty * i.unit_price)}):** ${i.bullets.join(", ")}${i.bullets.length ? "." : ""}`)
    .join("\n");

  const sections: Section[] = [
    {
      heading: "Project Scope & Deliverables",
      body: `${scope}\nAdditional pages beyond the approved scope, integrations or features require a separate written quotation and approval.`,
    },
    {
      heading: "Payment & Refunds",
      body: split
        ? `50% (${formatPeso(t.dueNow)}) is due before project work begins; the remaining 50% (${formatPeso(t.final)}) is due upon deployment. The initial payment is non-refundable once design or development starts, subject to applicable law. Any approved additional work is billed separately.`
        : `100% of the project fee (${formatPeso(t.oneTime)}) is due before project work begins. The payment is non-refundable once design or development starts, subject to applicable law. Any approved additional work is billed separately.`,
    },
    {
      heading: "Timeline & Client Responsibilities",
      body: `Work begins after agreement approval and cleared ${split ? "down payment" : "payment"}. ${clientName} will provide brand guidelines, content, business information and timely consolidated feedback. Milestones are subject to receipt of materials, stakeholder approvals and agreed scope; delays extend the schedule accordingly. The client will review and approve the completed site before deployment.`,
    },
  ];

  if (t.monthly > 0) {
    const includes = care.flatMap((i) => i.bullets).join("; ");
    sections.push({
      heading: `${careName} (${formatPeso(t.monthly)}/month)`,
      body: `Starts upon official website launch. Includes ${includes || "managed hosting, HTTPS and domain/DNS upkeep"}. Major redesigns and new functionality are separately quoted.\nFees recur monthly in advance on the launch billing date (or last day of shorter months). A ${grace === 7 ? "seven" : grace}-calendar-day grace period applies; hosting and website access may be suspended thereafter until overdue amounts are settled, subject to applicable law.`,
    });
  }

  sections.push(
    {
      heading: "Ownership, Domain & Cancellation",
      body: `${clientName} retains its business name, logo and supplied content and confirms permission to use them. Alipato retains website code and design framework ownership and grants ${clientName} use of the hosted site while the monthly plan is active. Any source-file transfer or buyout requires separately agreed written terms; no fixed buyout fee applies under this agreement. Domain registration and transfer arrangements will be confirmed in writing. Either party may cancel the monthly plan with 15 calendar days' written notice before the next billing date; otherwise cancellation takes effect at the end of the following billing cycle. Outstanding fees remain payable and hosting ends upon effective cancellation.`,
    },
    {
      heading: "Disclaimers, Liability & Governing Law",
      body: "Alipato follows local SEO best practices but does not guarantee rankings, inquiries or sales. To the extent permitted by law, Alipato is not liable for third-party outages beyond its reasonable control. AI responses may require human verification. The parties will agree on appropriate inquiry-data handling before launch. Philippine law governs this agreement, including RA 8792 (E-Commerce Act).",
    },
  );
  return sections;
}

/** Splits "**bold** normal" text into runs for rendering. */
export function boldRuns(text: string) {
  return text.split("**").map((t, i) => ({ text: t, bold: i % 2 === 1 }));
}
