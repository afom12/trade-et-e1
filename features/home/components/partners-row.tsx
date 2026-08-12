"use client";

import Image from "next/image";
import { useInView } from "@/hooks/use-animations";

const partnerLogos = [
  "/Partners/p1.png",
  "/Partners/p2.png",
  "/Partners/p3.png",
  "/Partners/p4.png",
  "/Partners/p5.png",
  "/Partners/p6.png",
  "/Partners/p7.png",
  "/Partners/p8.png",
  "/Partners/p9.png",
  "/Partners/p10.png",
  "/Partners/p11.png",
  "/Partners/p12.png",
  "/Partners/p13.png",
  "/Partners/p14.png",
];

export function PartnersRow() {
  const [containerRef, inView] = useInView();

  // Duplicate the logos for a continuous seamless marquee scroll
  const marqueeLogos = [...partnerLogos, ...partnerLogos, ...partnerLogos];

  return (
    <section ref={containerRef} className="border-t border-gray-200 bg-gray-50/50 py-3 lg:py-6 overflow-hidden">
      <div className="mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          {/* Section Label (hidden on mobile) */}
          <div
            className={`flex-shrink-0 text-center lg:text-left transition-all duration-700 hidden lg:block ${inView ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-4"
              }`}
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Our Partners &
            </p>
            <p className="text-sm font-semibold text-[#0c244b] leading-tight">
              Collaborators
            </p>
          </div>

          {/* Infinite Scrolling LogMarquee */}
          <div
            className={`relative flex-1 overflow-hidden transition-all duration-1000 ${inView ? "opacity-100 scale-100" : "opacity-0 scale-95"
              }`}
            style={{
              WebkitMaskImage: "linear-gradient(to right, transparent, white 15%, white 85%, transparent)",
              maskImage: "linear-gradient(to right, transparent, white 15%, white 85%, transparent)",
            }}
          >
            <div className="animate-marquee gap-8 items-center py-1">
              {marqueeLogos.map((logoUrl, idx) => (
                <div
                  key={`${logoUrl}-${idx}`}
                  className="relative h-7 w-20 lg:h-10 lg:w-24 flex-shrink-0 opacity-80 hover:opacity-100 hover:scale-105 transition-all duration-300"
                >
                  <Image
                    src={logoUrl}
                    alt="Partner logo"
                    fill
                    className="object-contain"
                    sizes="96px"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
