"use client";
import { Bell as BellIcon, CheckCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { markAllRead, markRead } from "@/app/(app)/notifications/actions";
import { createClient } from "@/lib/supabase/client";

export type BellItem = {
  id: string; kind: string; title: string; body: string | null; link: string | null; read_at: string | null; created_at: string;
};

const KIND_DOT: Record<string, string> = {
  invoice_overdue: "bg-bad",
  task_overdue: "bg-bad",
  invoice_due: "bg-warn",
  renewal_soon: "bg-warn",
  task_due: "bg-warn",
  payment_received: "bg-ok",
  quote_accepted: "bg-ok",
  agreement_signed: "bg-ok",
  site_live: "bg-ok",
};

function ago(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", timeZone: "Asia/Manila" });
}

export function Bell({ userId, initial }: { userId: string; initial: BellItem[] }) {
  const [items, setItems] = useState(initial);
  const [open, setOpen] = useState(false);
  const [ring, setRing] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const unread = items.filter((i) => !i.read_at).length;

  // New notifications arrive live (Supabase Realtime; RLS only delivers this user's rows).
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `recipient_id=eq.${userId}` },
        (payload) => {
          const n = payload.new as BellItem;
          setItems((list) => (list.some((i) => i.id === n.id) ? list : [n, ...list].slice(0, 30)));
          setRing(true);
          setTimeout(() => setRing(false), 900);
        },
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [userId]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const readOne = (id: string) => {
    setItems((list) => list.map((i) => (i.id === id && !i.read_at ? { ...i, read_at: new Date().toISOString() } : i)));
    void markRead(id);
  };
  const readAll = () => {
    const now = new Date().toISOString();
    setItems((list) => list.map((i) => (i.read_at ? i : { ...i, read_at: now })));
    void markAllRead();
  };

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        aria-haspopup="true"
        className="relative grid h-10 w-10 place-items-center rounded-lg text-ink-2 hover:bg-surface-2 hover:text-ink"
      >
        <BellIcon className={`h-5 w-5 ${ring ? "bell-ring" : ""}`} strokeWidth={1.75} />
        {unread > 0 && (
          <span className="flame-bg absolute right-1 top-1 grid min-w-[18px] place-items-center rounded-full px-1 text-[10px] font-semibold leading-[18px] text-white tabular-nums">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="menu-pop absolute right-0 top-12 z-40 w-[min(380px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-line bg-surface shadow-[0_16px_40px_-16px_rgb(28_26_36/0.35)]">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm font-semibold">Notifications</p>
            {unread > 0 && (
              <button type="button" onClick={readAll} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-ink-2 hover:bg-surface-2 hover:text-ink">
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>
          {items.length ? (
            <ul className="max-h-[min(480px,70vh)] divide-y divide-line overflow-y-auto">
              {items.map((n) => {
                const inner = (
                  <>
                    <span aria-hidden className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read_at ? "bg-transparent" : KIND_DOT[n.kind] ?? "bg-flame-1"}`} />
                    <span className="min-w-0 flex-1">
                      <span className={`block text-sm ${n.read_at ? "text-ink-2" : "font-medium text-ink"}`}>{n.title}</span>
                      {n.body && <span className="mt-0.5 block truncate text-xs text-ink-2">{n.body}</span>}
                      <span className="mt-1 block text-[11px] text-ink-2/80">{ago(n.created_at)}</span>
                    </span>
                  </>
                );
                const cls = "flex w-full gap-3 px-4 py-3 text-left hover:bg-surface-2/70";
                return (
                  <li key={n.id}>
                    {n.link ? (
                      <Link href={n.link} className={cls} onClick={() => { readOne(n.id); setOpen(false); }}>{inner}</Link>
                    ) : (
                      <button type="button" className={cls} onClick={() => readOne(n.id)}>{inner}</button>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-4 py-10 text-center text-sm text-ink-2">You’re all caught up.</p>
          )}
        </div>
      )}
    </div>
  );
}
