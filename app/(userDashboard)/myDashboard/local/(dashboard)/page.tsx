import { Bell, Search } from "lucide-react";

const monthly = [15, 8, 20, 5, 30, 45, 10, 22, 35, 7, 32, 27];
const maxValue = Math.max(...monthly);

export default function LocalDashboardHomePage() {
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eef1f5] px-5 py-4 dark:border-white/10 md:px-8">
        <div>
          <p className="text-sm text-[#6b7280] dark:text-slate-400">Good morning, Local Seller</p>
          <h1 className="text-xl font-bold">Local Marketplace Dashboard</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex h-11 items-center gap-2 rounded-full border border-[#e5e7eb] px-4 text-sm text-[#6b7280] dark:border-white/10 dark:text-slate-400">
            <Search className="h-4 w-4" />
            Search...
          </div>
          <button className="relative rounded-full border border-[#e5e7eb] p-2 dark:border-white/10">
            <Bell className="h-4 w-4" />
            <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-500" />
          </button>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-pink-200 to-fuchsia-200 text-xs font-bold text-[#3b1d2f] dark:from-pink-500/30 dark:to-fuchsia-500/30 dark:text-pink-100">
            LS
          </div>
        </div>
      </header>

      <div className="grid gap-4 p-5 md:grid-cols-[1fr_320px] md:p-8">
        <div className="space-y-4">
          <p className="text-sm text-[#6b7280] dark:text-slate-400">Domestic customer trends and product performance</p>

          <div className="grid gap-3 md:grid-cols-3">
            <StatCard title="Customers" value="45,000" trend="+7%" />
            <StatCard title="Total Sales" value="$45,000" trend="+7%" />
            <StatCard title="Total Orders" value="65,000" trend="-3.5%" down />
          </div>

          <div className="rounded-2xl border border-[#e8edf3] p-4 dark:border-white/10">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-2xl font-bold">Sales Revenue</p>
              <div className="rounded-full bg-[#f3f4f6] px-3 py-1 text-xs font-semibold dark:bg-white/10">1Y</div>
            </div>
            <div className="flex h-56 items-end gap-2">
              {monthly.map((value, index) => (
                <div key={`${value}-${index}`} className="flex flex-1 flex-col items-center gap-2">
                  <div
                    className="w-full rounded-t-lg bg-gradient-to-t from-[#3b82f6] to-[#60a5fa]"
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
            <p className="mb-3 text-2xl font-bold">Customers Statistics</p>
            <div className="mx-auto mb-4 h-48 w-48 rounded-full bg-[conic-gradient(#3b82f6_0_62%,#bfdbfe_62%_100%)] p-6">
              <div className="flex h-full w-full items-center justify-center rounded-full bg-white text-center dark:bg-[#101827]">
                <div>
                  <p className="text-lg font-bold">100%</p>
                  <p className="text-xs text-[#6b7280] dark:text-slate-400">Total Customers</p>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-[#6b7280] dark:text-slate-400">Male</p>
                <p className="text-3xl font-bold">942</p>
              </div>
              <div>
                <p className="text-[#6b7280] dark:text-slate-400">Female</p>
                <p className="text-3xl font-bold">2,452</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#e8edf3] p-4 dark:border-white/10">
            <p className="mb-3 text-2xl font-bold">Top Products</p>
            <table className="w-full text-left text-sm">
              <thead className="text-[#6b7280] dark:text-slate-400">
                <tr>
                  <th className="pb-2">No</th>
                  <th className="pb-2">Product</th>
                  <th className="pb-2">Review</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-[#eef1f5] dark:border-white/10">
                  <td className="py-2">1</td>
                  <td className="py-2 font-medium">Coffee Beans Premium</td>
                  <td className="py-2">★ 4.8</td>
                </tr>
                <tr className="border-t border-[#eef1f5] dark:border-white/10">
                  <td className="py-2">2</td>
                  <td className="py-2 font-medium">Organic Honey Jar</td>
                  <td className="py-2">★ 4.6</td>
                </tr>
                <tr className="border-t border-[#eef1f5] dark:border-white/10">
                  <td className="py-2">3</td>
                  <td className="py-2 font-medium">Handmade Basket</td>
                  <td className="py-2">★ 4.4</td>
                </tr>
              </tbody>
            </table>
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
  down = false,
}: {
  title: string;
  value: string;
  trend: string;
  down?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-[#e8edf3] p-4 dark:border-white/10">
      <p className="text-sm text-[#6b7280] dark:text-slate-400">{title}</p>
      <p className="mt-1 text-3xl font-bold">{value}</p>
      <p className={`mt-1 text-xs font-semibold ${down ? "text-red-500" : "text-emerald-500"}`}>{trend} vs previous month</p>
    </div>
  );
}
