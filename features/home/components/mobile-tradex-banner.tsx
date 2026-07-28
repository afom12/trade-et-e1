"use client";

import Link from "next/link";
import Image from "next/image";
import { Play } from "lucide-react";

export function MobileTradexBanner() {
  return (
    <section className="px-3 py-1.5 lg:hidden">
      <div className="relative rounded-xl overflow-hidden bg-gradient-to-r from-[#720e18] via-[#7a121c] to-[#4c050c] p-4 shadow-md">
        {/* Background Preview Graphic on the right half */}
        <div className="absolute right-0 top-0 bottom-0 w-[45%] opacity-35 z-0">
          <Image
            src="/images/tradex-tv-preview.png"
            alt="TradEx TV Preview"
            fill
            className="object-cover"
          />
          {/* Overlay fade to blend left */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#7a121c] via-transparent to-transparent" />
        </div>

        {/* Content wrapper */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          {/* Left Column */}
          <div className="flex-1">
            <h3 className="text-base font-extrabold text-white tracking-tight">
              TradEx TV
            </h3>
            <p className="text-[10px] text-white/80 font-medium">
              Business. Information. Growth.
            </p>
            <Link
              href="https://www.tradextv.com"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2.5 inline-flex items-center gap-1 rounded bg-white px-3 py-1 text-[10px] font-bold text-[#720e18] shadow transition hover:bg-gray-100"
            >
              Watch Now
              <Play className="h-2.5 w-2.5 fill-current text-[#720e18]" />
            </Link>
          </div>

          {/* Right Column */}
          <div className="flex-shrink-0 flex items-center gap-2 text-right">
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-white leading-tight">
                Ethiopia&apos;s Leading
              </p>
              <p className="text-[10px] font-extrabold text-white leading-tight">
                Business & Trade Channel
              </p>
              <p className="text-[8px] text-white/70 font-medium mt-0.5">
                Promote Your Business to Millions!
              </p>
            </div>
            
            {/* Play Button Icon */}
            <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-white text-[#720e18] shadow-lg transition transform active:scale-90 cursor-pointer">
              <Play className="h-5 w-5 fill-current ml-0.5" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
