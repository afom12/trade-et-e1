"use client";

import { useRef, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight, Plane } from "lucide-react";
import hubData from "@/features/home/data/business-hubs.json";
import { HomeSectionHeader } from "./home-section-header";

/** Card content lives in JSON so hubs can be added without touching the component. */
const { countryHubs: businessHubs, sectorHubs } = hubData;

type HubCard = {
  key: string;
  title: string;
  href: string;
  ariaLabel: string;
  imageAlt: string;
  image: string;
  description: string;
  label: ReactNode;
  badge?: string;
};

const hubCards: HubCard[] = [
  ...businessHubs.map((hub) => ({
    key: hub.slug,
    title: `${hub.name} Hub`,
    href: `/business-hubs/${hub.slug}`,
    ariaLabel: `Visit ${hub.name} Business Hub`,
    imageAlt: `${hub.name} Business Hub`,
    image: hub.image,
    description: hub.description,
    label: (
      <>
        <span className="text-xs leading-none" aria-hidden="true">{hub.flag}</span>
        {hub.code}
      </>
    ),
  })),
  ...sectorHubs.map((hub) => ({
    key: hub.href,
    title: hub.name,
    href: hub.href,
    ariaLabel: `Visit ${hub.name} Sector Hub`,
    imageAlt: `${hub.name} Sector Hub`,
    image: hub.image,
    description: hub.description,
    badge: hub.badge,
    label: (
      <>
        <Plane className="size-3 text-[#124b30]" aria-hidden="true" />
        {hub.code} · Sector hub
      </>
    ),
  })),
];

type BusinessHubsSectionProps = {
  idSuffix: "desktop" | "mobile";
};

export function BusinessHubsSection({ idSuffix }: BusinessHubsSectionProps) {
  const headingId = `business-hubs-heading-${idSuffix}`;
  const railRef = useRef<HTMLUListElement>(null);

  const slide = (direction: "left" | "right") => {
    if (!railRef.current) return;
    const scrollAmount = railRef.current.clientWidth * 0.6;
    railRef.current.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  };

  return (
    <section aria-labelledby={headingId} className="w-full min-w-0 space-y-3.5 sm:space-y-4">
      <HomeSectionHeader
        eyebrow="Trade worldwide"
        title="Explore Business Hubs"
        titleId={headingId}
        controls={
          <>
            <p className="text-[12px] font-medium text-[#8e9893] sm:hidden" aria-hidden="true">
              Swipe →
            </p>
            {/* Desktop Slide Controls */}
            <div className="hidden items-center gap-1 sm:flex">
              <button
                type="button"
                onClick={() => slide("left")}
                aria-label="Slide business hubs left"
                className="flex size-7 items-center justify-center rounded-full border border-[#e3e8e5] bg-white text-[#55605a] transition hover:bg-[#f4f7f5] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#144f33]"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => slide("right")}
                aria-label="Slide business hubs right"
                className="flex size-7 items-center justify-center rounded-full border border-[#e3e8e5] bg-white text-[#55605a] transition hover:bg-[#f4f7f5] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#144f33]"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </>
        }
      />

      {/* Rail bleeds to the screen edge on mobile/tablet, aligned to the page gutter */}
      <ul
        ref={railRef}
        data-testid="business-hubs-rail"
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto scroll-smooth px-4 pb-2 pt-1 no-scrollbar sm:-mx-6 sm:py-1 sm:pb-1.5 sm:scroll-px-6 sm:gap-3 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0"
      >
        {hubCards.map((hub) => (
          <li key={hub.key} className="flex w-[164px] shrink-0 snap-start sm:w-[190px]">
            <article className="group relative flex w-full flex-col overflow-hidden rounded-[20px] border border-[#edf0ee] bg-white shadow-[0_6px_18px_-10px_rgba(17,24,28,0.14)] sm:shadow-[0_2px_10px_rgba(0,0,0,0.03)] transition duration-200 hover:-translate-y-0.5 hover:border-[#144f33]/30 hover:shadow-md sm:rounded-[22px]">
              <div className="relative h-[100px] w-full overflow-hidden bg-[#f3f4f3] sm:h-[110px]">
                <Image
                  src={hub.image}
                  alt={hub.imageAlt}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                  sizes="220px"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/25 via-transparent to-transparent" />
                {hub.badge && (
                  <span className="absolute left-2 top-2 rounded-full bg-[#b8f249] px-2 py-0.5 text-[10px] sm:text-[8.5px] font-bold uppercase tracking-wider text-[#141d17] shadow-sm sm:left-2.5 sm:top-2.5">
                    {hub.badge}
                  </span>
                )}
              </div>

              <div className="relative flex flex-1 flex-col px-3 pb-3.5 pt-2.5">
                <div className="flex items-center justify-between gap-1.5">
                  <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#6b7570] sm:text-[9.5px]">
                    {hub.label}
                  </p>
                  <ArrowUpRight className="size-3.5 shrink-0 text-[#8e9893] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#144f33]" aria-hidden="true" />
                </div>

                <h3 className="mt-1 line-clamp-1 text-[13.5px] font-semibold leading-snug text-[#141d18] transition-colors group-hover:text-[#144f33] sm:text-[13px]">
                  {hub.title}
                </h3>

                <Link
                  href={hub.href}
                  aria-label={hub.ariaLabel}
                  className="mt-2 inline-flex w-fit items-center text-[12px] font-semibold text-[#144f33] sm:text-[11px] transition after:absolute after:inset-0 after:content-[''] hover:text-[#0d3b25] focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#144f33]"
                >
                  Explore hub →
                </Link>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}
