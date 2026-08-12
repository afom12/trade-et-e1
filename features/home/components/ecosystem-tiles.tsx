"use client";

import Link from "next/link";
import Image from "next/image";
import { useInView } from "@/hooks/use-animations";

const ecosystemServices = [
  {
    logo: "/logo-only/Ethio-International Expo-short.png",
    title: "Ethio-International Expo",
    subtitle: "Join global buyers & exhibitors",
    cta: "Learn More",
    href: "http://ethiointernationalexpo.com/",
    color: "#1a6b3c",
  },
  {
    logo: "/logo-only/Tesbinn-short-logo.png",
    title: "TESBINN Training",
    subtitle: "Build Skills. Grow Business",
    cta: "Explore Courses",
    href: "https://tesbinn.com",
    color: "#1a6b3c",
  },
  {
    logo: "/logo-only/Enisra-short-logo.png",
    title: "Enisra Jobs",
    subtitle: "Find Jobs, Hire Talent.",
    cta: "Find Jobs",
    href: "https://enisra.com",
    color: "#1a6b3c",
  },
  {
    logo: "/logo-only/Import Export-short-logo.png",
    title: "Import Export Deals",
    subtitle: "Discover Verified Trade Deals",
    cta: "View Deals",
    href: "/marketplace/b2b",
    color: "#1a6b3c",
  },
  {
    logo: "/logo-only/TEM E-commerce-short-logo.png",
    title: "TEM E-Commerce",
    subtitle: "B2C Digital Marketplace",
    cta: "Shop Now",
    href: "/marketplace/local",
    color: "#1a6b3c",
  },
];

export function EcosystemTiles() {
  const [containerRef, inView] = useInView();

  return (
    <section ref={containerRef} className="border-b border-gray-200 bg-white">
      <div className="mx-auto max-w-[1500px] px-4 py-5 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:gap-4">
          {ecosystemServices.map((service, idx) => (
            <Link
              key={service.title}
              href={service.href}
              className={`group flex items-center gap-3.5 rounded-none border border-gray-150 bg-white p-3.5 shadow-sm transition-all duration-500 hover:-translate-y-1 hover:border-green-200 hover:shadow-md ${
                inView
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
              style={{ transitionDelay: `${idx * 100}ms` }}
            >
              {/* Logo Area in Circle Box */}
              <div className="relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-full border border-gray-100 bg-gray-50/50 p-1 flex items-center justify-center shadow-inner transition-transform duration-300 group-hover:scale-108 group-hover:bg-[#e8f5ed]">
                <Image
                  src={service.logo}
                  alt={service.title}
                  width={36}
                  height={36}
                  className="object-contain rounded-full"
                />
              </div>

              {/* Text Area */}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900 leading-snug group-hover:text-[#1a6b3c] transition-colors">
                  {service.title}
                </p>
                <p className="mt-0.5 text-xs text-gray-500 leading-normal truncate">
                  {service.subtitle}
                </p>
                <p
                  className="mt-1 text-xs font-medium flex items-center gap-0.5 group-hover:underline"
                  style={{ color: service.color }}
                >
                  {service.cta} →
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
