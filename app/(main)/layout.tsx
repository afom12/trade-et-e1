import { Suspense } from "react";
import { Navigation } from "@/components/navigation";
import { SellIntentResume } from "@/features/onboarding/components/sell-intent-resume";
import { PendingContactResume } from "@/features/onboarding/components/pending-contact-resume";
import { MobileBottomTabBar } from "@/features/home/components/mobile-bottom-tab-bar";

export default function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <Navigation />
      {children}

      {/* Mobile Bottom Tab Bar — shown on every page in this section while on mobile */}
      <MobileBottomTabBar />
      {/* Reopens the Sell journey after sign-in or from a seller track link. */}
      <Suspense fallback={null}>
        <SellIntentResume />
      </Suspense>
      {/* Reopens Contact supplier after signing in from it. */}
      <PendingContactResume />
      <div aria-hidden className="h-[calc(4rem+env(safe-area-inset-bottom))] lg:hidden" />
    </>
  );
}
