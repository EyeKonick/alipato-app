"use client";
import type { ComponentProps, ReactNode } from "react";
import { useFormStatus } from "react-dom";

const control =
  "mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none transition-[border-color,box-shadow] duration-150 hover:border-ink/25 focus:border-flame-1 focus:ring-3 focus:ring-flame-1/15";

export function Field({ label, children, hint, className = "" }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={`block text-sm ${className}`}>
      <span className="text-ink-2">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-2">{hint}</span>}
    </label>
  );
}

export const Input = (p: ComponentProps<"input">) => <input {...p} className={`${control} ${p.className ?? ""}`} />;
export const Textarea = (p: ComponentProps<"textarea">) => <textarea rows={3} {...p} className={`${control} ${p.className ?? ""}`} />;
export const Select = (p: ComponentProps<"select">) => <select {...p} className={`${control} ${p.className ?? ""}`} />;

export function SubmitButton({ children, pendingText = "Saving…" }: { children: ReactNode; pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className="flame-bg inline-flex min-h-10 items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white shadow-sm disabled:cursor-wait disabled:opacity-70">
      {pending && <span aria-hidden className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
      {pending ? pendingText : children}
    </button>
  );
}

export function ConfirmButton({ children, message, className = "" }: { children: ReactNode; message: string; className?: string }) {
  return (
    <button
      className={className || "rounded-lg px-3 py-2 text-sm text-bad hover:bg-bad/10"}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}

export function FormError({ error }: { error?: string }) {
  return error ? <p className="rounded-lg bg-bad/10 px-3 py-2 text-sm text-bad">{error}</p> : null;
}
