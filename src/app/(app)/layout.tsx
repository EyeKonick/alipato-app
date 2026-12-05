import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Sidebar } from "@/components/sidebar";
import { PageTransition } from "@/components/page-transition";
import { Topbar } from "@/components/topbar";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  await connection(); // always per-request: never prerender a signed-in view
  if (!supabaseConfigured) redirect("/login");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, active")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile?.active) redirect("/auth/signout");
  const { data: notifications } = await supabase
    .from("notifications")
    .select("id, kind, title, body, link, read_at, created_at")
    .eq("recipient_id", user.id)
    .order("created_at", { ascending: false })
    .limit(30);

  return (
    <div className="mx-auto flex min-h-screen max-w-[1800px] md:gap-3 md:p-3">
      <a href="#main" className="sr-only z-50 rounded-lg bg-surface px-4 py-2 text-sm font-medium focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar name={profile.full_name || user.email?.split("@")[0] || ""} userId={user.id} notifications={notifications ?? []} />
        <main id="main" className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-5 lg:py-7">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
    </div>
  );
}
