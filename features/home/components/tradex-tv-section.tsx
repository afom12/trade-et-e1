"use client";

import Image from "next/image";
import Link from "next/link";
import { Play } from "lucide-react";

export function TradexTvSection() {
  return (
    <div className="rounded-xl border border-gray-200 bg-white overflow-hidden h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h3 className="text-sm font-bold text-gray-900">
          TradEx TV – Live Business Channel
        </h3>
        <span className="inline-flex items-center gap-1 rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white uppercase tracking-wide">
          <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
          Live
        </span>
      </div>

      {/* Video preview */}
      <div className="relative">
        <Image
          src="/images/tradex-tv-preview.png"
          alt="TradEx TV Live Business Channel"
          width={400}
          height={225}
          className="w-full h-[200px] object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <button
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-[#0c244b] shadow-lg transition hover:bg-white hover:scale-110"
          aria-label="Play video"
        >
          <Play className="h-5 w-5 fill-current ml-0.5" />
        </button>
      </div>

      {/* Info */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-900">
            Live: Global Coffee Market Update
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Ethiopian Coffee Export Opportunities
          </p>
        </div>
        <Link
          href="/tradex-tv"
          className="mt-3 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0c244b] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#152e5a]"
        >
          Watch Live Now
          <Play className="h-3.5 w-3.5 fill-current" />
        </Link>
      </div>
    </div>
  );
}
