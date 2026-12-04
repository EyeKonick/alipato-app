"use client";
import { useActionState } from "react";
import { signIn, type LoginState } from "./actions";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <label className="block text-sm">
        <span className="text-ink-2">Username</span>
        <input name="username" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} required
          className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2.5 outline-none transition-[border-color,box-shadow] duration-150 hover:border-ink/25 focus:border-flame-1 focus:ring-3 focus:ring-flame-1/15" />
      </label>
      <label className="block text-sm">
        <span className="text-ink-2">Password</span>
        <input name="password" type="password" autoComplete="current-password" required
          className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2.5 outline-none transition-[border-color,box-shadow] duration-150 hover:border-ink/25 focus:border-flame-1 focus:ring-3 focus:ring-flame-1/15" />
      </label>
      {state.error && <p role="alert" className="menu-pop rounded-lg bg-bad/10 px-3 py-2 text-sm text-bad">{state.error}</p>}
      <button disabled={pending}
        className="flame-bg inline-flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium text-white disabled:cursor-wait disabled:opacity-70">
        {pending && <span aria-hidden className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
