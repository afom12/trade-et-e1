"use client";

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { Menu, Heart } from "lucide-react";

import { AdminSidebar } from "./admin-sidebar";
import { ModeToggle } from "@/components/mode-toggle";
import { AdminDashboardTour } from "@/features/onboarding/components/dashboard-tours";
import { AdminSearchPopover } from "./admin-search-popover";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import { authClient } from "@/lib/auth-client";
import { SHOW_DASHBOARD_GUIDE_EVENT } from "@/lib/dashboard-guide";

export function AdminDashboardShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: session } = authClient.useSession();

  // The page guide can start from the account menu inside the mobile sidebar;
  // close the sidebar so the guide can spotlight the page behind it.
  useEffect(() => {
    const close = () => setMobileOpen(false);
    window.addEventListener(SHOW_DASHBOARD_GUIDE_EVENT, close);
    return () => window.removeEventListener(SHOW_DASHBOARD_GUIDE_EVENT, close);
  }, []);

  const userName = session?.user?.name || session?.user?.email || "";
  const initials =
    userName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "A";

  return (
    <div className="admin-dashboard-typography min-h-screen bg-[#f4f6f5] text-slate-900 dark:bg-[#0b1223] dark:text-slate-100 flex flex-col md:flex-row">
      {/* ── Mobile Sidebar Slide-over Drawer Backdrop (< md) ── */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs transition-opacity md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ── Mobile Sidebar Drawer Container (< md) ── */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-72 transform bg-[#f8faf9] dark:bg-[#0f172a] shadow-2xl transition-transform duration-300 ease-in-out md:hidden ${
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
        {/* Sticky Top Header Bar */}
        <header className="sticky top-0 z-30 flex h-14 sm:h-15 w-full items-center justify-between border-b border-slate-200/80 bg-[#f4f6f5]/90 px-4 sm:px-6 lg:px-8 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0b1223]/90 shadow-2xs transition-all">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="flex h-8.5 w-8.5 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 md:hidden active:scale-95 transition-all"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4.5 w-4.5 text-[#0b4627] dark:text-emerald-400" />
            </button>
            <Link href="/" className="flex items-center md:hidden">
              <span className="text-xs font-extrabold tracking-tight text-slate-900 dark:text-white">
                Admin Portal
              </span>
            </Link>
          </div>

          {/* Header Action Buttons */}
          <div className="flex items-center gap-2.5 sm:gap-3.5 ml-auto">
            <ModeToggle />

            <AdminSearchPopover />

            <NotificationBell className="h-8.5 w-8.5 rounded-full bg-white border border-slate-200/80 text-slate-600 shadow-2xs hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300" />

            {/* Signed-in admin (account actions live in the sidebar profile menu) */}
            <div className="flex items-center gap-2 pl-1 sm:pl-2 border-l border-slate-200 dark:border-slate-800">
              <div className="flex h-8.5 w-8.5 items-center justify-center rounded-full bg-[#0b4627] text-xs font-bold text-white shadow-2xs">
                {initials}
              </div>
              {userName && (
                <div className="hidden sm:block text-left leading-tight">
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white leading-none">
                    {userName}
                  </p>
                  <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                    Admin
                  </p>
                </div>
              )}
            </div>
          </div>
        </header>

        <main data-tour="page-content" className="flex-1 overflow-y-auto min-w-0 p-3 sm:p-4 md:p-5 lg:p-6">
          {children}
        </main>

        {/* Footer matching reference image */}
        <footer className="py-5 text-center text-xs font-medium text-slate-500 dark:text-slate-400 border-t border-slate-200/60 dark:border-slate-800/80">
          <p className="flex items-center justify-center gap-1 flex-wrap px-4">
            © {new Date().getFullYear()} <span className="font-bold text-slate-700 dark:text-slate-300">TradeEthiopia.com</span>. All rights reserved.
            <span className="inline-flex items-center gap-1 text-slate-400">
              <Heart className="h-3.5 w-3.5 fill-rose-400 text-rose-400 inline" /> Built with passion for Ethiopian businesses.
            </span>
          </p>
        </footer>
      </div>
      <AdminDashboardTour />
    </div>
  );
}


