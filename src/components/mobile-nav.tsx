"use client";
import { Menu, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Logo } from "./logo";
import { NavLinks } from "./nav-links";

const EXIT_MS = 160;

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // The drawer leaves faster than it arrived, then unmounts.
  const close = useCallback(() => {
    setClosing(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { setOpen(false); setClosing(false); }, EXIT_MS);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, close]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-expanded={open}
        className="-ml-2 grid h-11 w-11 place-items-center rounded-lg text-ink-2 hover:bg-surface-2 md:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>
      {open && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu" data-closing={closing || undefined}>
          <div className="drawer-scrim absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={close} />
          <div className="drawer-panel sidebar-scroll relative flex h-full w-72 max-w-[85vw] flex-col overflow-y-auto bg-sidebar pb-4 text-sidebar-ink shadow-[16px_0_48px_-16px_rgb(0_0_0/0.45)]">
            <div className="flex h-16 shrink-0 items-center justify-between pl-6 pr-3 text-white">
              <Logo />
              <button type="button" onClick={close} aria-label="Close menu"
                className="grid h-11 w-11 place-items-center rounded-lg hover:bg-white/10">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex flex-1 flex-col pt-2">
              <NavLinks onNavigate={close} marker="nav-active-drawer" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
