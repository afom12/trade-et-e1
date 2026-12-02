import type { AdminDashboardData } from "@/lib/admin-dashboard-data";
import { cn } from "@/lib/utils";
import { Panel } from "./panel";

/**
 * Where companies stand: live for buyers, verified but with an incomplete
 * profile (hidden from public supplier lists), or not verified yet. Ordered
 * from most to least ready, as one blue ramp plus neutral gray.
 */
export function SupplierHealth({ suppliers }: { suppliers: AdminDashboardData["suppliers"] }) {
  const { total, verified, live } = suppliers;
  const segments = [
    { id: "live", label: "Complete profile", value: live, color: "bg-[#2a78d6] dark:bg-[#3987e5]" },
    { id: "incomplete", label: "Verified, profile incomplete", value: Math.max(0, verified - live), color: "bg-[#86b6ef] dark:bg-[#1c5cab]" },
    { id: "unverified", label: "Not verified", value: Math.max(0, total - verified), color: "bg-[#c3c2b7] dark:bg-[#383835]" },
  ];

  return (
    <Panel
      title="Supplier profiles"
      description={`${total.toLocaleString()} companies`}
      action={{ href: "/dashboard/suppliers", label: "Suppliers" }}
    >
      {total === 0 ? (
        <p className="text-xs text-slate-500">No companies yet.</p>
      ) : (
        <>
          <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full" role="img" aria-label={segments.map((s) => `${s.label}: ${s.value}`).join(", ")}>
            {segments
              .filter((s) => s.value > 0)
              .map((s) => (
                <div
                  key={s.id}
                  title={`${s.label}: ${s.value.toLocaleString()}`}
                  className={cn("h-full first:rounded-l-full last:rounded-r-full", s.color)}
                  style={{ width: `${(s.value / total) * 100}%` }}
                />
              ))}
          </div>
          <ul className="mt-4 space-y-2.5">
            {segments.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 text-xs">
                <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <span className={cn("h-2.5 w-2.5 rounded-sm", s.color)} aria-hidden="true" />
                  {s.label}
                </span>
                <span className="tabular-nums">
                  <strong className="font-bold text-slate-900 dark:text-white">{s.value.toLocaleString()}</strong>
                  <span className="text-slate-400"> · {Math.round((s.value / total) * 100)}%</span>
                </span>
              </li>
            ))}
          </ul>
          {verified > live && (
            <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-[11.5px] text-slate-600 dark:bg-white/[0.03] dark:text-slate-300">
              {(verified - live).toLocaleString()} verified compan{verified - live === 1 ? "y is" : "ies are"} listed after
              complete profiles, with initials instead of a logo. Open Suppliers and use “Continue setup”.
            </p>
          )}
        </>
      )}
    </Panel>
  );
}
