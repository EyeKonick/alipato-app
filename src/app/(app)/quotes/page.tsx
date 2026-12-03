import { ComingSoon } from "@/components/ui";

export const metadata = { title: "Quotes & Agreements" };

export default function Page() {
  return (
    <ComingSoon
      title="Quotes & Agreements"
      items={["Plan templates that prefill quotes; every price editable per client", "Quotation PDF in the Alipato layout", "Service Agreement PDF from an accepted quote (50/50 or full upfront)"]}
    />
  );
}
