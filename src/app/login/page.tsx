import { Logo } from "@/components/logo";
import { supabaseConfigured } from "@/lib/supabase/env";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };
export const instant = false;

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return (
    <main className="grid min-h-screen gap-3 p-3 md:grid-cols-2">
      <section className="login-enter relative hidden flex-col justify-between overflow-hidden rounded-3xl border border-line bg-[#f7eff6] p-12 text-ink md:flex">
        <Logo />
        <div>
          <h1 className="text-4xl font-semibold leading-tight">
            Every client, peso and <span className="flame-text">deadline</span> in one place.
          </h1>
          <p className="mt-4 max-w-md text-ink-2">
            Demos, live sites, retainers, expenses and tasks for the Alipato team.
          </p>
        </div>
        <p className="text-xs text-ink-2">Private workspace · team members only</p>
      </section>
      <section className="flex items-center justify-center rounded-3xl border border-line bg-surface p-6 sm:p-8">
        <div className="login-enter w-full max-w-sm">
          <div className="mb-8 md:hidden"><Logo /></div>
          <h2 className="text-2xl font-semibold">Sign in</h2>
          <p className="mb-6 mt-1 text-sm text-ink-2">Accounts are created by invitation only.</p>
          {!supabaseConfigured && (
            <p className="mb-4 rounded-lg border border-warn/30 bg-warn/10 p-3 text-sm text-warn">
              Supabase keys are missing. Copy <code>.env.local.example</code> to <code>.env.local</code> and fill it in.
            </p>
          )}
          <LoginForm next={typeof next === "string" ? next : "/"} />
        </div>
      </section>
    </main>
  );
}
