import Link from "next/link";
import { Building2, Film, Package, ShieldCheck, Tag, Users, type LucideIcon } from "lucide-react";

import { Panel } from "./panel";

const ACTIONS: Array<{ href: string; label: string; detail: string; icon: LucideIcon }> = [
  { href: "/dashboard/suppliers/new", label: "Add a company", detail: "Set up a supplier profile", icon: Building2 },
  { href: "/dashboard/products", label: "Moderate products", detail: "Approve or reject listings", icon: Package },
  { href: "/dashboard/company-verifications", label: "Verify companies", detail: "Check submitted documents", icon: ShieldCheck },
  { href: "/dashboard/package-manager?tab=requests", label: "Package requests", detail: "Approve bank transfers", icon: Tag },
  { href: "/dashboard/promotions", label: "Homepage promotions", detail: "Videos and banners", icon: Film },
  { href: "/dashboard/users", label: "Manage users", detail: "Accounts and roles", icon: Users },
];

export function QuickActions() {
  return (
    <Panel title="Quick actions">
      <ul className="grid grid-cols-2 gap-2">
        {ACTIONS.map((action) => (
          <li key={action.href}>
            <Link
              href={action.href}
              className="group flex h-full flex-col gap-2 rounded-xl border border-slate-200/80 p-3 transition hover:border-[#0b4627]/40 hover:bg-emerald-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b4627]/40 dark:border-slate-800 dark:hover:border-emerald-500/30 dark:hover:bg-emerald-500/5"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-[#0b4627] transition group-hover:bg-[#0b4627] group-hover:text-white dark:bg-emerald-950/50 dark:text-emerald-400">
                <action.icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-xs font-bold text-slate-900 dark:text-white">{action.label}</span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">{action.detail}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
