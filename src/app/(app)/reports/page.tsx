import { ComingSoon } from "@/components/ui";

export const metadata = { title: "Reports" };

export default function Page() {
  return (
    <ComingSoon
      title="Reports"
      items={["Monthly and yearly income, expenses and profit", "Breakdown by client and category, MRR trend", "CSV export"]}
    />
  );
}
