import { MoreHorizontal, Search, Filter, EllipsisVertical } from "lucide-react";

const summaryCards = [
  { title: "Total Sales", value: "$34,456.00", delta: "+14%", down: false },
  { title: "Total Order", value: "3456", delta: "-17%", down: true },
  { title: "Total Revenue", value: "$1,456.00", delta: "+14%", down: false },
  { title: "Total Customer", value: "42,456", delta: "-11%", down: true },
];

const products = [
  { name: "Shirt", price: "$76.89", category: "Man Cloths", qty: "128", amount: "$6,647.15" },
  { name: "T-Shirt", price: "$79.80", category: "Women Cloths", qty: "89", amount: "$6,647.15" },
  { name: "Pant", price: "$86.65", category: "Kid Cloths", qty: "74", amount: "$6,647.15" },
  { name: "Sweater", price: "$56.07", category: "Man Cloths", qty: "69", amount: "$6,647.15" },
];

export default function AdminDashboardPage() {
  return (
    <>
      <header className="flex items-center justify-between border-b border-slate-300/70 px-4 py-5 dark:border-white/10 md:px-8">
        <h1 className="text-3xl font-bold tracking-tight">Report Analysis</h1>
        <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-white/10">
          <Search className="h-5 w-5" />
        </button>
      </header>

      <div className="space-y-4 p-4 md:p-6">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((item) => (
            <article key={item.title} className="rounded-2xl border border-slate-300/70 bg-white p-5 dark:border-white/10 dark:bg-[#0f172a]">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm text-slate-500 dark:text-slate-400">{item.title}</p>
                <MoreHorizontal className="h-4 w-4 text-slate-400" />
              </div>
              <p className="text-4xl font-bold">{item.value}</p>
              <p className={`mt-3 text-sm font-semibold ${item.down ? "text-red-500" : "text-emerald-500"}`}>
                {item.delta} <span className="ml-2 font-normal text-slate-500 dark:text-slate-400">in the last month</span>
              </p>
            </article>
          ))}
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.8fr_1fr]">
          <section className="rounded-2xl border border-slate-300/70 bg-white p-5 dark:border-white/10 dark:bg-[#0f172a]">
            <div className="mb-4 flex items-center gap-4">
              <p className="text-3xl font-bold">Revenue</p>
              <p className="text-sm text-emerald-600">Current Week $58,211</p>
              <p className="text-sm text-violet-600">Previous Week $68,768</p>
            </div>
            <div className="h-64 rounded-xl border border-slate-200 bg-gradient-to-b from-violet-50 to-white p-4 dark:border-white/10 dark:from-violet-500/10 dark:to-[#0f172a]">
              <div className="relative h-full w-full overflow-hidden rounded-lg">
                <svg viewBox="0 0 600 220" className="h-full w-full">
                  <polyline points="10,120 100,140 190,130 280,110 370,80 460,60 560,65" fill="none" stroke="#059669" strokeWidth="4" />
                  <polyline points="10,140 100,90 190,85 280,110 370,120 460,100 560,45" fill="none" stroke="#7c3aed" strokeWidth="4" />
                </svg>
              </div>
            </div>
          </section>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
            <section className="rounded-2xl border border-slate-300/70 bg-white p-5 dark:border-white/10 dark:bg-[#0f172a]">
              <p className="mb-4 text-3xl font-bold">Sales By Location</p>
              <div className="mb-4 h-24 rounded-xl bg-[radial-gradient(circle_at_20%_30%,#dbeafe,transparent_40%),radial-gradient(circle_at_70%_45%,#ddd6fe,transparent_45%),#eef2f7] dark:bg-[radial-gradient(circle_at_20%_30%,#1d4ed8,transparent_40%),radial-gradient(circle_at_70%_45%,#7c3aed,transparent_45%),#1e293b]" />
              <div className="space-y-2 text-sm">
                <Row label="New York" value="72K" />
                <Row label="San Francisco" value="39K" />
                <Row label="Sydney" value="25K" />
                <Row label="Singapore" value="61K" />
              </div>
            </section>

            <section className="rounded-2xl border border-slate-300/70 bg-white p-5 dark:border-white/10 dark:bg-[#0f172a]">
              <p className="mb-3 text-3xl font-bold">Monthly Target</p>
              <div className="mx-auto h-36 w-36 rounded-full border-[12px] border-violet-200 border-t-violet-600 dark:border-violet-900 dark:border-t-violet-400" />
              <p className="mt-3 text-center text-4xl font-bold">75.34%</p>
              <p className="text-center text-sm text-slate-500 dark:text-slate-400">You earn $3267 today, keep up your good work.</p>
            </section>
          </div>
        </div>

        <section className="rounded-2xl border border-slate-300/70 bg-white p-4 dark:border-white/10 dark:bg-[#0f172a] md:p-5">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-3xl font-bold">Top Selling Products</p>
            <div className="flex items-center gap-2">
              <button className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm dark:border-white/20">
                <Filter className="h-4 w-4" /> Filter
              </button>
              <button className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm dark:border-white/20">See All</button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="text-slate-500 dark:text-slate-400">
                <tr className="border-y border-slate-300/70 dark:border-white/10">
                  <th className="py-3">Product Name</th>
                  <th className="py-3">Price</th>
                  <th className="py-3">Category</th>
                  <th className="py-3">Quantity</th>
                  <th className="py-3">Amount</th>
                  <th className="py-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.name} className="border-b border-slate-200 dark:border-white/10">
                    <td className="py-3 font-medium">{product.name}</td>
                    <td className="py-3">{product.price}</td>
                    <td className="py-3">{product.category}</td>
                    <td className="py-3">{product.qty}</td>
                    <td className="py-3">{product.amount}</td>
                    <td className="py-3">
                      <button className="rounded-md p-1 hover:bg-slate-200/70 dark:hover:bg-white/10">
                        <EllipsisVertical className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span>{label}</span>
        <span className="font-semibold">{value}</span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10">
        <div className="h-1.5 w-3/4 rounded-full bg-violet-500" />
      </div>
    </div>
  );
}
