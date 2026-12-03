import { ComingSoon } from "@/components/ui";

export const metadata = { title: "Billing & Income" };

export default function Page() {
  return (
    <ComingSoon
      title="Billing & Income"
      items={["Milestone invoices (down payment, final payment)", "Monthly retainer invoices created automatically on the billing date", "Overdue after the 7-day grace period; record GCash/bank/cash payments"]}
    />
  );
}
