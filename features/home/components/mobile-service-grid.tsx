"use client";

import { useEffect, useRef, useState, type ComponentType, type CSSProperties } from "react";
import Link from "next/link";
import { Building2, Container, Earth, LayoutGrid, Store } from "lucide-react";
import {
  TesbinnIcon,
  BunaTaleIcon,
  TradexTvIcon,
  EnisraIcon,
  type BrandIconProps,
} from "@/components/icons/custom-brand-icons";
import { AfricaIcon } from "@/components/icons/africa-icon";
import { HomeSectionHeader } from "./home-section-header";

type LineIconProps = { className?: string; style?: CSSProperties; strokeWidth?: number | string };

type Service = { label: string; href: string } & (
  | { isBrand: true; icon: ComponentType<BrandIconProps> }
  | { isBrand?: false; icon: ComponentType<LineIconProps> }
);

// Trade features first, then the sister brands, then "More". "​" lets "Import/Export" wrap at the slash.
const services: Service[] = [
  { icon: Store, label: "Local\nProducts", href: "/marketplace/local/products" },
  { icon: AfricaIcon, label: "Africa\nMarketplace", href: "/marketplace/africa/products" },
  { icon: Earth, label: "Global\nMarketplace", href: "/global/products" },
  { icon: Building2, label: "B2B\nTrade", href: "/marketplace/b2b/products" },
  { icon: Container, label: "Import/​Export\nDeals", href: "/marketplace/b2b/products" },
  { icon: TesbinnIcon, label: "TESBINN\nTraining", href: "https://tesbinn.com", isBrand: true },
  { icon: TradexTvIcon, label: "TradeEx TV\nMedia", href: "https://www.tradextv.com", isBrand: true },
  { icon: EnisraIcon, label: "Enisra\nJobs", href: "https://enisra.com", isBrand: true },
  { icon: BunaTaleIcon, label: "BunaTale\nCoffee", href: "https://www.bunatalecoffee.com", isBrand: true },
  { icon: LayoutGrid, label: "More\nServices", href: "/services" },
];

/** Visible share of the rail (thumb width) and how far it is scrolled (0–1). */
type RailProgress = { visible: number; position: number };

export function MobileServiceGrid() {
  const railRef = useRef<HTMLUListElement>(null);
  // Server and first client render use the same estimate; the effect measures the real rail.
  const [progress, setProgress] = useState<RailProgress>({ visible: 0.45, position: 0 });

  const measure = () => {
    const rail = railRef.current;
    if (!rail) return;
    const maxScroll = rail.scrollWidth - rail.clientWidth;
    setProgress({
      visible: Math.min(1, rail.clientWidth / rail.scrollWidth),
      position: maxScroll > 0 ? rail.scrollLeft / maxScroll : 0,
    });
  };

  useEffect(() => {
    const frame = window.requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <section aria-labelledby="mobile-services-heading" className="space-y-3.5 lg:hidden">
      <HomeSectionHeader
        title="Browse services"
        titleId="mobile-services-heading"
        action={{ href: "/services", label: "View all" }}
      />

      {/*
        One swipeable row that bleeds to the screen edge: the next tile peeks in
        and the progress track below shows how much is left. Every tile shares
        one style: white surface, hairline border, brand-green line icon (sister
        brands keep their own logo).
      */}
      <ul
        ref={railRef}
        onScroll={measure}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto px-4 pb-1 pt-0.5 no-scrollbar sm:-mx-6 sm:scroll-px-6 sm:gap-3 sm:px-6"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {services.map((service) => {
          const external = service.href.startsWith("http");
          return (
            <li key={service.label} className="w-[74px] shrink-0 snap-start sm:w-[84px]">
              <Link
                href={service.href}
                target={external ? "_blank" : undefined}
                rel={external ? "noopener noreferrer" : undefined}
                className="group flex flex-col items-center gap-2 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-[#144f33] focus-visible:ring-offset-2"
              >
                <span className="flex h-[60px] w-[60px] items-center justify-center rounded-[20px] border border-[#e6ebe8] bg-gradient-to-b from-white to-[#f8faf9] shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_14px_-8px_rgba(16,24,40,0.14)] transition duration-200 group-hover:border-[#144f33]/30 group-active:scale-95 sm:h-[64px] sm:w-[64px]">
                  {service.isBrand ? (
                    <service.icon className="h-[34px] w-[34px] shrink-0 object-contain" size={34} />
                  ) : (
                    <service.icon className="h-[26px] w-[26px] text-[#124b30]" strokeWidth={1.6} />
                  )}
                </span>
                <span className="whitespace-pre-line text-center text-[11px] font-medium leading-[1.25] text-[#3d4a42] transition-colors group-hover:text-[#124b30] sm:text-[11.5px]">
                  {service.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      {/* Scroll progress: hidden when every tile already fits (wide tablets). */}
      {progress.visible < 1 ? (
        <div aria-hidden="true" className="relative mx-auto h-1 w-10 overflow-hidden rounded-full bg-[#dfe5e2]">
          <span
            className="absolute inset-y-0 rounded-full bg-[#124b30] transition-[left] duration-150 ease-out"
            style={{
              width: `${progress.visible * 100}%`,
              left: `${progress.position * (1 - progress.visible) * 100}%`,
            }}
          />
        </div>
      ) : null}
    </section>
  );
}
