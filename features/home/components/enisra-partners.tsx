"use client";

import Image from "next/image";
import { useInView } from "@/hooks/use-animations";
import { Briefcase, CheckCircle2 } from "lucide-react";

const ecosystemCompanies = [
  {
    name: "TradeEthiopia",
    type: "E-Commerce & Digital Trade",
    logo: "/company-logos/Tradethiopia.png",
    location: "Addis Ababa",
  },
  {
    name: "Enisra Jobs",
    type: "Recruitment & Career development",
    logo: "/company-logos/Enisra.png",
    location: "Addis Ababa",
  },
  {
    name: "TESBINN School",
    type: "Education & Skills Training",
    logo: "/company-logos/tesbinn.png",
    location: "Addis Ababa",
  },
  {
    name: "BunaTale Coffee",
    type: "Premium Coffee Export",
    logo: "/company-logos/Buna-Tale.png",
    location: "Yirgacheffe Hub",
  },
  {
    name: "TradEx TV Media",
    type: "Business News & Media Channel",
    logo: "/company-logos/TETV Transparent.png",
    location: "Addis Ababa Studio",
  },
  {
    name: "Import Export Deals",
    type: "Global B2B Brokerage",
    logo: "/company-logos/Import Export.png",
    location: "National Portal",
  },
  {
    name: "Ethio-International Expo",
    type: "International Trade Expositions",
    logo: "/company-logos/Ethio-International Expo.png",
    location: "Millennium Hall",
  },
  {
    name: "TEM E-Commerce",
    type: "B2C Digital Marketplace",
    logo: "/company-logos/TEM-Transparent.png",
    location: "Addis Ababa",
  },
  {
    name: "Tradex Platform",
    type: "Financial Technology & Trade",
    logo: "/company-logos/Tradex.png",
    location: "Addis Ababa Hub",
  },
];

export function EnisraPartners() {
  const [containerRef, inView] = useInView();

  // Duplicate items for a continuous marquee loop
  const marqueeItems = [...ecosystemCompanies, ...ecosystemCompanies];

  return (
    <section
      ref={containerRef}
      className="border-t border-gray-200 bg-white py-12 overflow-hidden"
    >
      <div className="mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-10">
        {/* Header */}
        <div
          className={`mb-8 text-center transition-all duration-700 ${
            inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          <div className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-[#1a6b3c] border border-green-200/50 mb-3 animate-pulse">
            <Briefcase className="h-3.5 w-3.5" />
            TradeEthiopia Ecosystem & Platforms
          </div>
          <h2 className="text-xl font-bold text-[#0c244b] sm:text-2xl lg:text-3xl tracking-tight">
            Our Digital Ecosystem & Business Portals
          </h2>
          <p className="mt-2 text-sm text-gray-500 max-w-2xl mx-auto">
            Explore our specialized digital brands supporting trade, jobs, media, education, and logistics in Ethiopia.
          </p>
        </div>

        {/* Infinite Scrolling Marquee Container */}
        <div
          className={`relative w-full overflow-hidden transition-all duration-1000 ${
            inView ? "opacity-100 scale-100" : "opacity-0 scale-95"
          }`}
          style={{
            WebkitMaskImage: "linear-gradient(to right, transparent, white 15%, white 85%, transparent)",
            maskImage: "linear-gradient(to right, transparent, white 15%, white 85%, transparent)",
          }}
        >

          {/* Scrolling track */}
          <div className="animate-marquee gap-5 py-3">
            {marqueeItems.map((company, index) => (
              <div
                key={`${company.name}-${index}`}
                className="flex items-center gap-4 rounded-2xl border border-gray-150 bg-white p-4 shadow-sm transition-all duration-300 hover:border-green-300 hover:shadow-lg w-[280px] flex-shrink-0 cursor-pointer group"
              >
                {/* Real Company Logo */}
                <div className="relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-xl bg-gray-50/50 border border-gray-100 p-1 flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                  <Image
                    src={company.logo}
                    alt={company.name}
                    width={40}
                    height={40}
                    className="object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <p className="text-xs font-extrabold text-gray-900 truncate leading-tight group-hover:text-[#1a6b3c] transition-colors">
                      {company.name}
                    </p>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#1a6b3c] flex-shrink-0" />
                  </div>
                  <p className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider mt-0.5 truncate">
                    {company.type}
                  </p>
                  <p className="text-[9px] text-gray-400 leading-none mt-1">
                    {company.location}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
