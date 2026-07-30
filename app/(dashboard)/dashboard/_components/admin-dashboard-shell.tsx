"use client";

import { ReactNode, useState } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";

import { AdminSidebar } from "./admin-sidebar";
import { ModeToggle } from "@/components/mode-toggle";
import { AdminDashboardTour } from "@/features/onboarding/components/dashboard-tours";

export function AdminDashboardShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#f3f4f6] text-slate-800 dark:bg-[#0b1223] dark:text-slate-100 flex flex-col md:flex-row">
      {/* ── Mobile Sticky Top Navbar (< md) ── */}
      <header className="sticky top-0 z-40 flex h-14 w-full items-center justify-between border-b border-slate-200/80 bg-[#f8f8fa] px-4 dark:border-slate-800 dark:bg-[#111827] md:hidden shadow-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 active:scale-95 transition-all"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5 text-violet-600 dark:text-violet-400" />
          </button>
          <Link href="/" className="flex items-center gap-2">
            <div className="rounded-md bg-gradient-to-br from-violet-600 to-indigo-600 px-2 py-0.5 text-xs font-black text-white">
              TE
            </div>
            <span className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
              Admin Portal
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <ModeToggle />
        </div>
      </header>

      {/* ── Mobile Sidebar Slide-over Drawer Backdrop (< md) ── */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs transition-opacity md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ── Mobile Sidebar Drawer Container (< md) ── */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-72 transform bg-[#f8f8fa] dark:bg-[#111827] shadow-2xl transition-transform duration-300 ease-in-out md:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <AdminSidebar onClose={() => setMobileOpen(false)} />
      </div>

      {/* ── Desktop Permanent Fixed Sidebar (md+) ── */}
      <div className="hidden md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:w-64 md:flex-col border-r border-slate-200/80 dark:border-slate-800/80">
        <AdminSidebar />
      </div>

      {/* ── Main Content Area ── */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0 min-h-screen">
        <main data-tour="page-content" className="flex-1 overflow-y-auto min-w-0 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
      <AdminDashboardTour />
    </div>
  );
}
