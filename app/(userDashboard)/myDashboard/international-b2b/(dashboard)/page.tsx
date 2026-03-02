import { Bell, Search } from "lucide-react";

const monthly = [10, 12, 18, 24, 29, 34, 28, 30, 36, 41, 43, 47];
const maxValue = Math.max(...monthly);

export default function InternationalB2BDashboardHomePage() {
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eef1f5] px-5 py-4 dark:border-white/10 md:px-8">
        <div>
          <p className="text-sm text-[#6b7280] dark:text-slate-400">Good morning, Export Manager</p>
          <h1 className="text-xl font-bold">International B2B Dashboard</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex h-11 items-center gap-2 rounded-full border border-[#e5e7eb] px-4 text-sm text-[#6b7280] dark:border-white/10 dark:text-slate-400">
            <Search className="h-4 w-4" />
            Search RFQs...
          </div>
          <button className="relative rounded-full border border-[#e5e7eb] p-2 dark:border-white/10">
            <Bell className="h-4 w-4" />
            <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-500" />
          </button>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-cyan-200 to-teal-200 text-xs font-bold text-[#12383b] dark:from-cyan-500/30 dark:to-teal-500/30 dark:text-cyan-100">
            EM
          </div>
        </div>
      </header>

      <div className="grid gap-4 p-5 md:grid-cols-[1fr_340px] md:p-8">
        <div className="space-y-4">
          <p className="text-sm text-[#6b7280] dark:text-slate-400">Wholesale inquiries, RFQs, and cross-border pipeline</p>

          <div className="grid gap-3 md:grid-cols-3">
            <StatCard title="Open RFQs" value="312" trend="+11%" />
            <StatCard title="Qualified Buyers" value="1,274" trend="+6%" />
            <StatCard title="Pipeline Value" value="$3.8M" trend="+9%" />
          </div>

          <div className="rounded-2xl border border-[#e8edf3] p-4 dark:border-white/10">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-2xl font-bold">Revenue by Month</p>
              <div className="rounded-full bg-[#f3f4f6] px-3 py-1 text-xs font-semibold dark:bg-white/10">1Y</div>
            </div>
            <div className="flex h-56 items-end gap-2">
              {monthly.map((value, index) => (
                <div key={`${value}-${index}`} className="flex flex-1 flex-col items-center gap-2">
                  <div
                    className="w-full rounded-t-lg bg-gradient-to-t from-[#10b981] to-[#34d399]"
                    style={{ height: `${Math.max((value / maxValue) * 100, 8)}%` }}
                  />
                  <span className="text-[10px] font-semibold text-[#6b7280] dark:text-slate-400">
                    {["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][index]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-[#e8edf3] p-4 dark:border-white/10">
            <p className="mb-3 text-2xl font-bold">Buyer Regions</p>
            <div className="space-y-3 text-sm">
              <RegionRow name="Europe" share={64} color="#3b82f6" />
              <RegionRow name="Middle East" share={52} color="#14b8a6" />
              <RegionRow name="Asia" share={48} color="#22c55e" />
              <RegionRow name="North America" share={36} color="#ef4444" />
              <RegionRow name="Africa" share={21} color="#a855f7" />
            </div>
          </div>

          <div className="rounded-2xl border border-[#e8edf3] p-4 dark:border-white/10">
            <p className="mb-3 text-2xl font-bold">Top Export Lines</p>
            <ul className="space-y-2 text-sm">
              <li className="rounded-lg bg-[#f8fafc] px-3 py-2 dark:bg-white/5">Green Coffee Export</li>
              <li className="rounded-lg bg-[#f8fafc] px-3 py-2 dark:bg-white/5">Sesame Seeds Bulk</li>
              <li className="rounded-lg bg-[#f8fafc] px-3 py-2 dark:bg-white/5">Oilseed Contract Lot</li>
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}

function StatCard({
  title,
  value,
  trend,
}: {
  title: string;
  value: string;
  trend: string;
}) {
  return (
    <div className="rounded-2xl border border-[#e8edf3] p-4 dark:border-white/10">
      <p className="text-sm text-[#6b7280] dark:text-slate-400">{title}</p>
      <p className="mt-1 text-3xl font-bold">{value}</p>
      <p className="mt-1 text-xs font-semibold text-emerald-500">{trend} vs previous month</p>
    </div>
  );
}

function RegionRow({ name, share, color }: { name: string; share: number; color: string }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs font-semibold">
        <span>{name}</span>
        <span>{share}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-[#e5e7eb] dark:bg-white/10">
        <div className="h-1.5 rounded-full" style={{ width: `${share}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}
