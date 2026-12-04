"use client";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Logo } from "./logo";
import { NavLinks } from "./nav-links";

export function MobileNav() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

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
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="drawer-scrim absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
          <div className="drawer-panel relative flex h-full w-72 max-w-[85vw] flex-col overflow-y-auto bg-sidebar text-sidebar-ink">
            <div className="flex items-center justify-between px-5 py-5 text-white">
              <Logo />
              <button type="button" onClick={() => setOpen(false)} aria-label="Close menu"
                className="grid h-11 w-11 place-items-center rounded-lg hover:bg-white/10">
                <X className="h-5 w-5" />
              </button>
            </div>
            <NavLinks onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}
