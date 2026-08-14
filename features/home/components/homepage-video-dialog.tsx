"use client";

import Link from "next/link";
import { Film, X } from "lucide-react";

export function HomepageVideoDialog({
  title,
  subtitle,
  videoUrl,
  poster,
  ctaText,
  ctaHref,
  onClose,
}: {
  title: string;
  subtitle: string;
  videoUrl: string;
  poster: string;
  ctaText: string;
  ctaHref: string;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-md animate-in fade-in duration-200 sm:p-6">
      <div className="relative w-full max-w-4xl space-y-0 overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/20 text-emerald-400">
              <Film className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-xs font-semibold leading-tight text-white sm:text-sm">
                {title}
              </h3>
              <p className="text-[10px] text-slate-400">
                {subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative flex aspect-video items-center justify-center overflow-hidden bg-black">
          <video
            controls
            autoPlay
            preload="metadata"
            className="h-full w-full object-contain"
            poster={poster}
            src={videoUrl}
          >
            Your browser does not support playing HTML5 videos.
          </video>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-950 px-4 py-3 text-white">
          <p className="text-[11px] font-medium text-slate-300">
            Explore this featured TradeEthiopia promotion.
          </p>
          <Link
            href={ctaHref}
            onClick={onClose}
            className="whitespace-nowrap rounded-full bg-[#f97316] px-4 py-1.5 text-xs font-semibold text-white shadow-md transition-all hover:bg-[#ea580c]"
          >
            {ctaText} &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
