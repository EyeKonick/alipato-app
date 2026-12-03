import {
  BarChart3, CheckSquare, FileText, FolderKanban, LayoutDashboard,
  Receipt, Settings, Users, Wallet, Activity,
} from "lucide-react";

export const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/quotes", label: "Quotes & Agreements", icon: FileText },
  { href: "/billing", label: "Billing & Income", icon: Wallet },
  { href: "/expenses", label: "Expenses & Subscriptions", icon: Receipt },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/analytics", label: "Site Analytics", icon: Activity },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

