import Link from "next/link";
import { Building2, Package, PhoneCall, Tag, UserPlus, type LucideIcon } from "lucide-react";

import type { ActivityItem } from "@/lib/admin-dashboard-data";
import { timeAgo } from "@/lib/admin-dashboard-metrics";
import { Panel } from "./panel";

const KIND_ICON: Record<ActivityItem["kind"], LucideIcon> = {
  user: UserPlus,
  company: Building2,
  product: Package,
  lead: PhoneCall,
  package: Tag,
};

/** The latest sign-ups, companies, listings, leads and package requests, newest first. */
export function RecentActivity({ items, generatedAt }: { items: ActivityItem[]; generatedAt: string }) {
  const now = new Date(generatedAt);
  return (
    <Panel title="Recent activity" description="Latest across the platform" className="lg:col-span-2">
      {items.length === 0 ? (
        <p className="text-xs text-slate-500">Nothing yet.</p>
      ) : (
        <ul className="grid gap-x-6 sm:grid-cols-2">
          {items.map((item) => {
            const Icon = KIND_ICON[item.kind];
            return (
              <li key={item.id} className="border-b border-slate-100 dark:border-white/5">
                <Link
                  href={item.href}
                  className="group flex items-center gap-3 rounded-lg py-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b4627]/40"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-bold text-slate-900 group-hover:text-[#0b4627] dark:text-white dark:group-hover:text-emerald-400">
                      {item.title}
                    </span>
                    <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">{item.detail}</span>
                  </span>
                  <time dateTime={item.at} className="shrink-0 text-[11px] text-slate-400">
                    {timeAgo(new Date(item.at), now)}
                  </time>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
