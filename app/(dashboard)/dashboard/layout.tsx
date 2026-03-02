import type { ReactNode } from "react";

import { AdminSidebar } from "./_components/admin-sidebar";

export default function AdminDashboardLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-[#d9dde2] text-slate-800 dark:bg-[#0b1020] dark:text-slate-100">
      <div className="grid min-h-screen w-full grid-cols-1 overflow-hidden bg-[#f7f8fa] dark:bg-[#0f172a] md:grid-cols-[240px_1fr]">
        <AdminSidebar />

        <section className="min-w-0 bg-[#f3f4f6] dark:bg-[#0b1223]">{children}</section>
      </div>
    </main>
  );
}
