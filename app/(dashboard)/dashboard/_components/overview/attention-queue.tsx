import Link from "next/link";
import { AlertOctagon, ArrowUpRight, CheckCircle2, Clock, Inbox, type LucideIcon } from "lucide-react";

import type { AttentionItem } from "@/lib/admin-dashboard-data";
import { cn } from "@/lib/utils";

const TONES: Record<AttentionItem["tone"], { icon: LucideIcon; label: string; card: string; badge: string }> = {
  critical: {
    icon: AlertOctagon,
    label: "Urgent",
    card: "border-rose-200 hover:border-rose-300 dark:border-rose-900/60",
    badge: "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300",
  },
  warning: {
    icon: Clock,
    label: "Waiting",
    card: "border-amber-200 hover:border-amber-300 dark:border-amber-900/50",
    badge: "bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
  },
  info: {
    icon: Inbox,
    label: "New",
    card: "border-slate-200 hover:border-slate-300 dark:border-slate-800",
    badge: "bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300",
  },
};

/** Work waiting on an admin. Every card opens the page where it is handled. */
export function AttentionQueue({ items }: { items: AttentionItem[] }) {
  const total = items.reduce((sum, item) => sum + item.count, 0);

  if (items.length === 0) {
    return (
      <section className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/20">
        <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" aria-hidden="true" />
        <div>
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">All caught up</h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            No products, payments, packages, verifications or enquiries are waiting for review.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="attention-heading" className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="attention-heading" className="text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-white">
          Needs your attention
        </h2>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          {total.toLocaleString()} item{total === 1 ? "" : "s"} across {items.length} queue{items.length === 1 ? "" : "s"}
        </p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item) => {
          const tone = TONES[item.tone];
          return (
            <li key={item.id}>
              <Link
                href={item.href}
                className={cn(
                  "group flex h-full flex-col rounded-2xl border bg-white p-4 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b4627] dark:bg-slate-900",
                  tone.card,
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold", tone.badge)}>
                    <tone.icon className="h-3 w-3" aria-hidden="true" />
                    {tone.label}
                  </span>
                  <ArrowUpRight
                    className="h-4 w-4 text-slate-300 transition group-hover:text-[#0b4627] dark:text-slate-600 dark:group-hover:text-emerald-400"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-3 text-3xl font-black leading-none text-slate-900 dark:text-white">
                  {item.count.toLocaleString()}
                </p>
                <p className="mt-1.5 text-sm font-bold text-slate-800 dark:text-slate-100">{item.label}</p>
                <p className="mt-0.5 text-[11.5px] leading-snug text-slate-500 dark:text-slate-400">{item.detail}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
