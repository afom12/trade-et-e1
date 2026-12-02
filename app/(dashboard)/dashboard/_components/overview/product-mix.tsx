import Link from "next/link";

import type { AdminDashboardData } from "@/lib/admin-dashboard-data";
import { Panel } from "./panel";

/** Live (approved) listings per marketplace, one hue, each bar labelled with its value. */
export function ProductMix({ mix }: { mix: AdminDashboardData["productMix"] }) {
  const max = Math.max(1, ...mix.map((m) => m.approved));
  const total = mix.reduce((sum, m) => sum + m.approved, 0);

  return (
    <Panel
      title="Live listings by marketplace"
      description={`${total.toLocaleString()} approved listings in total`}
      action={{ href: "/dashboard/products", label: "Products" }}
    >
      <ul className="space-y-3.5">
        {mix.map((m) => (
          <li key={m.id}>
            <Link
              href={m.href}
              title={`${m.label}: ${m.approved.toLocaleString()} live, ${m.pending.toLocaleString()} pending`}
              className="group block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b4627]/40"
            >
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-700 group-hover:text-slate-900 dark:text-slate-300 dark:group-hover:text-white">
                  {m.label}
                </span>
                <span className="tabular-nums">
                  <strong className="font-bold text-slate-900 dark:text-white">{m.approved.toLocaleString()}</strong>
                  {m.pending > 0 && <span className="text-amber-700 dark:text-amber-400"> · {m.pending} pending</span>}
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full rounded-full bg-slate-100 dark:bg-white/5">
                <div
                  className="h-full rounded-full bg-[#2a78d6] transition-[filter] group-hover:brightness-110 dark:bg-[#3987e5]"
                  style={{ width: `${m.approved === 0 ? 0 : Math.max(2, (m.approved / max) * 100)}%` }}
                />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
