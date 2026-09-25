"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";

const businessHubs = [
  {
    name: "China",
    slug: "china",
    code: "CN",
    flag: "🇨🇳",
    description: "Guangzhou, Yiwu, and Shenzhen sourcing, suppliers, cargo, and travel.",
    image: "/images/hubs/china.jpg",
  },
  {
    name: "Dubai / UAE",
    slug: "dubai-uae",
    code: "AE",
    flag: "🇦🇪",
    description: "Trading, sourcing, cargo, Ethiopian businesses, travel, and services.",
    image: "/images/hubs/dubai.jpg",
  },
  {
    name: "Türkiye",
    slug: "turkiye",
    code: "TR",
    flag: "🇹🇷",
    description: "Textiles, machinery, construction materials, sourcing, and trade.",
    image: "/images/hubs/turkiye.jpg",
  },
  {
    name: "South Africa",
    slug: "south-africa",
    code: "ZA",
    flag: "🇿🇦",
    description: "Ethiopian businesses, products, services, and trade opportunities.",
    image: "/images/hubs/south-africa.jpg",
  },
  {
    name: "Thailand",
    slug: "thailand",
    code: "TH",
    flag: "🇹🇭",
    description: "Products, sourcing, tourism-related business, cargo, and services.",
    image: "/images/hubs/thailand.jpg",
  },
  {
    name: "Saudi Arabia",
    slug: "saudi-arabia",
    code: "SA",
    flag: "🇸🇦",
    description: "Ethiopian products, businesses, cargo, services, and opportunities.",
    image: "/images/hubs/saudi-arabia.jpg",
  },
  {
    name: "U.S.",
    slug: "united-states",
    code: "US",
    flag: "🇺🇸",
    description: "Diaspora businesses, Ethiopian products, import/export, and trade.",
    image: "/images/hubs/united-states.jpg",
  },
  {
    name: "Europe",
    slug: "europe",
    code: "EU",
    flag: "🇪🇺",
    description: "Ethiopian businesses, buyers, exporters, and diaspora trade.",
    image: "/images/hubs/europe.jpg",
  },
  {
    name: "Africa",
    slug: "africa",
    code: "AF",
    flag: "🌍",
    description: "AfCFTA, African buyers, sellers, logistics, and opportunities.",
    image: "/images/hubs/africa.jpg",
  },
] as const;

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
    <section
      aria-labelledby={headingId}
      className="border-y border-slate-200 bg-white py-4 sm:py-5"
    >
      <div className="mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-10">
        <div className="mb-2.5 flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-600">
              Trade worldwide
            </p>
            <h2 id={headingId} className="text-base font-bold text-[#0c244b] sm:text-lg">
              Explore Business Hubs
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <p className="text-xs text-slate-400 sm:hidden" aria-hidden="true">
              Swipe →
            </p>
            {/* Desktop Slide Controls */}
            <div className="hidden sm:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => slide("left")}
                aria-label="Slide business hubs left"
                className="flex size-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-blue-400 hover:bg-blue-50/50 hover:text-blue-600 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => slide("right")}
                aria-label="Slide business hubs right"
                className="flex size-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-blue-400 hover:bg-blue-50/50 hover:text-blue-600 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        </div>

        <ul
          ref={railRef}
          data-testid="business-hubs-rail"
          className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 pt-1 no-scrollbar scroll-smooth sm:-mx-6 sm:gap-3.5 sm:px-6 lg:mx-0 lg:px-0"
        >
          {businessHubs.map((hub) => (
            <li
              key={hub.name}
              className="flex w-[180px] min-w-[180px] max-w-[200px] shrink-0 snap-start sm:w-[200px] sm:min-w-[200px] sm:max-w-[220px]"
            >
              <article className="group flex w-full flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-[0_4px_14px_-8px_rgba(15,23,42,0.15)] transition duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md">
                <div className="relative h-24 sm:h-28 w-full overflow-hidden border-b border-slate-100 bg-slate-100">
                  <Image
                    src={hub.image}
                    alt={`${hub.name} Business Hub`}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-110"
                    sizes="220px"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/25 via-transparent to-transparent" />
                </div>

                <div className="relative flex flex-1 flex-col p-3 sm:p-3.5">
                  <div className="flex items-center justify-between gap-1.5">
                    <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      <span className="text-xs leading-none" aria-hidden="true">{hub.flag}</span>
                      {hub.code}
                    </p>
                    <ArrowUpRight className="size-3.5 shrink-0 text-slate-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-blue-600" aria-hidden="true" />
                  </div>

                  <h3 className="mt-1 text-[13px] font-semibold leading-snug text-slate-900 line-clamp-1 sm:text-sm">
                    {hub.name} Hub
                  </h3>

                  <p className="mt-1 line-clamp-2 min-h-[2rem] text-[11px] leading-4 text-slate-500">
                    {hub.description}
                  </p>

                  <Link
                    href={`/business-hubs/${hub.slug}`}
                    aria-label={`Visit ${hub.name} Business Hub`}
                    className="mt-2.5 inline-flex w-fit items-center text-[11px] font-semibold text-blue-600 transition hover:text-blue-800 focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    Explore hub →
                  </Link>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
