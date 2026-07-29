import type { ReactNode } from "react";
import { requireAuthPage } from "@/lib/require-auth";
import { BuyerDashboardHeader } from "@/features/buyer-dashboard/components/buyer-dashboard-header";
import { MobileBottomNav } from "@/features/buyer-dashboard/components/mobile-bottom-nav";
import { BuyerDashboardTour } from "@/features/onboarding/components/dashboard-tours";

export default async function BuyerDashboardLayout({ children }: { children: ReactNode }) {
  await requireAuthPage("/mydashboard/buyer");

  return (
    <main className="min-h-screen bg-[#f7faf8] text-[#1f2937] dark:bg-[#070c18] dark:text-slate-100">
      <BuyerDashboardHeader />
      <div className="mx-auto max-w-[1600px] px-3 py-5 pb-24 sm:px-6 sm:py-6 sm:pb-10">{children}</div>
      <MobileBottomNav />
      <BuyerDashboardTour />
    </main>
  );
}
