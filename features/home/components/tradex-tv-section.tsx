"use client";

import Image from "next/image";
import Link from "next/link";
import { Play } from "lucide-react";

export function TradexTvSection() {
  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden h-full flex flex-col justify-between shadow-2xs">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100">
          <h3 className="text-xs font-semibold text-slate-900 line-clamp-1">
            TradEx TV &ndash; Live Business Channel
          </h3>
          <span className="inline-flex items-center gap-1 rounded-full bg-red-500 px-2.5 py-0.5 text-[9px] font-semibold text-white uppercase tracking-wider shrink-0 shadow-xs">
            <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
            LIVE
          </span>
        </div>

        {/* Video Preview: Taller Image Container matching Screenshot Exactly */}
        <div className="relative w-full h-[225px] sm:h-[235px] bg-slate-900 flex items-center justify-center overflow-hidden">
          <Image
            src="/images/tradex-tv-preview.png"
            alt="TradEx TV Live Channel"
            fill
            className="object-cover object-top opacity-95"
            unoptimized
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent pointer-events-none" />
          <button
            className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-slate-900 shadow-xl transition hover:bg-white hover:scale-110 active:scale-95"
            aria-label="Play video"
          >
            <Play className="h-5 w-5 fill-slate-900 ml-0.5" />
          </button>
        </div>

        {/* Title Details */}
        <div className="p-4 space-y-1">
          <p className="text-xs font-semibold text-slate-900 line-clamp-2 leading-snug">
            Live: Global Coffee Market Update
          </p>
          <p className="text-[11px] text-slate-500 font-medium line-clamp-1">
            Ethiopian Coffee Export Opportunities
          </p>
        </div>
      </div>

      {/* Black Navy Action Button at Bottom */}
      <div className="p-4 pt-0">
        <Link
          href="https://www.tradextv.com"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0b1e3d] hover:bg-[#132c54] px-4 py-3.5 text-xs font-semibold text-white shadow-md transition-all active:scale-95"
        >
          Watch Live Now
          <Play className="h-3.5 w-3.5 fill-white" />
        </Link>
      </div>
    </div>
  );
}
