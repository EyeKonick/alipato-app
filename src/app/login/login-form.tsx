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
          className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2.5 outline-none focus:border-flame-1" />
      </label>
      <label className="block text-sm">
        <span className="text-ink-2">Password</span>
        <input name="password" type="password" autoComplete="current-password" required
          className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2.5 outline-none focus:border-flame-1" />
      </label>
      {state.error && <p className="text-sm text-bad">{state.error}</p>}
      <button disabled={pending}
        className="flame-bg w-full rounded-lg py-2.5 text-sm font-medium text-white shadow-sm disabled:opacity-60">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
