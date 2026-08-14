import { Navigation } from "@/components/navigation";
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
      <div className="h-16 lg:hidden" />
    </>
  );
}
