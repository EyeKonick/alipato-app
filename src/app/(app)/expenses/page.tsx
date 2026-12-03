import { ComingSoon } from "@/components/ui";

export const metadata = { title: "Expenses & Subscriptions" };

export default function Page() {
  return (
    <ComingSoon
      title="Expenses & Subscriptions"
      items={["One-off expenses by category", "Domains, hosting and tools with renewal dates", "Link costs to a client to see per-client profit"]}
    />
  );
}
