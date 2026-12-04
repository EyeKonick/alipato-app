"use client";
import { useActionState, type ReactNode } from "react";
import { FormError, SubmitButton } from "@/components/form";
import type { FormState } from "./actions";

/** A settings card form with its own saved / error line. */
export function SettingsForm({
  action, children, submit,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>; children: ReactNode; submit: string;
}) {
  const [state, run] = useActionState<FormState, FormData>(action, {});
  return (
    <form action={run} className="space-y-4">
      <FormError error={state.error} />
      {state.ok && <p role="status" className="rounded-lg bg-ok/10 px-3 py-2 text-sm text-ok">{state.ok}</p>}
      {children}
      <SubmitButton>{submit}</SubmitButton>
    </form>
  );
}
