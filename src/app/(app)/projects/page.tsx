import { ComingSoon } from "@/components/ui";

export const metadata = { title: "Projects" };

export default function Page() {
  return (
    <ComingSoon
      title="Projects"
      items={["Demo and production sites per client", "Demo URL, live URL, domain, host, repo, launch date", "Assigned members and analytics site key"]}
    />
  );
}
