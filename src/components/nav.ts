import type { LucideIcon } from "lucide-react";
import {
  BarChart3, CheckSquare, FileText, FolderKanban, LayoutDashboard,
  Receipt, Settings, Users, Wallet, Activity,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

/** Grouped the way the founders work: the pipeline, the money, the live sites. */
export const NAV_GROUPS = [
  {
    label: null,
    items: [{ href: "/", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Work",
    items: [
      { href: "/clients", label: "Clients", icon: Users },
      { href: "/projects", label: "Projects", icon: FolderKanban },
      { href: "/tasks", label: "Tasks", icon: CheckSquare },
    ],
  },
  {
    label: "Money",
    items: [
      { href: "/quotes", label: "Quotes & Agreements", icon: FileText },
      { href: "/billing", label: "Billing & Income", icon: Wallet },
      { href: "/expenses", label: "Expenses & Subscriptions", icon: Receipt },
      { href: "/reports", label: "Reports", icon: BarChart3 },
    ],
  },
  {
    label: "Sites",
    items: [{ href: "/analytics", label: "Site Analytics", icon: Activity }],
  },
] satisfies { label: string | null; items: NavItem[] }[];

export const NAV_FOOTER: NavItem[] = [{ href: "/settings", label: "Settings", icon: Settings }];

export const NAV: NavItem[] = [...NAV_GROUPS.flatMap((g) => g.items), ...NAV_FOOTER];
