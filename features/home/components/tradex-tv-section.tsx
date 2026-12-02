import Image from "next/image";
import Link from "next/link";
import { Play } from "lucide-react";
import { HomeSectionHeader } from "./home-section-header";

export function TradexTvSection() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[22px] border border-[#edf0ee] bg-white shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 px-4 pb-3 pt-4">
        <HomeSectionHeader
          as="h3"
          size="sm"
          eyebrow="TradEx TV"
          title="Live Business Channel"
          className="min-w-0 flex-1"
        />
        <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full bg-red-500 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white shadow-xs">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
          LIVE
        </span>
      </div>

      {/* Video preview, inset with rounded corners like the product cards.
          It grows to fill the column so the card has no dead space when the
          center column is taller than this card's content. */}
      <div className="flex min-h-[200px] flex-1 px-3">
        <div className="relative flex w-full items-center justify-center overflow-hidden rounded-[16px] bg-slate-900">
          <Image
            src="/images/tradex-tv-preview.png"
            alt="TradEx TV Live Channel"
            fill
            sizes="240px"
            className="object-cover object-top opacity-95"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
          <button
            className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-slate-900 shadow-xl transition hover:scale-110 hover:bg-white active:scale-95"
            aria-label="Play video"
          >
            <Play className="ml-0.5 h-5 w-5 fill-slate-900" />
          </button>
        </div>
      </div>

      {/* Title Details */}
      <div className="space-y-1 px-4 pb-3 pt-3.5">
        <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-[#141d18]">
          Live: Global Coffee Market Update
        </p>
        <p className="line-clamp-1 text-[11px] font-normal text-[#6b7570]">
          Ethiopian Coffee Export Opportunities
        </p>
      </div>

      {/* Action */}
      <div className="px-4 pb-4">
        <Link
          href="https://www.tradextv.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-full items-center justify-center gap-2 rounded-[14px] bg-[#124b30] px-4 py-2.5 text-[12px] font-semibold text-white shadow-xs transition-all hover:bg-[#18603e] active:scale-95"
        >
          Watch Live Now
          <Play className="h-3.5 w-3.5 fill-[#b8f249] text-[#b8f249]" />
        </Link>
      </div>
    </div>
  );
}
