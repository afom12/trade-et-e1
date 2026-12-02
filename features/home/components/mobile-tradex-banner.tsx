import Link from "next/link";
import Image from "next/image";
import { Play } from "lucide-react";
import { TradexTvIcon } from "@/components/icons/custom-brand-icons";

const TRADEX_URL = "https://www.tradextv.com";

/**
 * Mobile/tablet TradEx TV promo: copy and a "Watch now" button on the left, a
 * studio video thumbnail with a play button on the right, on the channel's
 * maroon brand surface. Desktop shows TradexTvSection instead.
 */
export function MobileTradexBanner() {
  return (
    <section aria-label="TradEx TV" className="lg:hidden">
      <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#8a1521] via-[#6a0f19] to-[#3f040b] p-4 text-white shadow-[0_16px_32px_-16px_rgba(76,5,12,0.7)] ring-1 ring-inset ring-white/10 sm:rounded-[26px] sm:p-5">
        {/* Soft light from the top-left corner gives the flat gradient some depth. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_0%_0%,rgba(255,255,255,0.14),transparent_55%)]"
        />

        <div className="relative flex items-stretch gap-3.5 sm:gap-5">
          {/* Copy */}
          <div className="flex min-w-0 flex-1 flex-col justify-center py-0.5">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/10 py-1 pl-1 pr-2.5 ring-1 ring-inset ring-white/15">
              <span aria-hidden="true" className="flex h-5 w-5 items-center justify-center overflow-hidden rounded-full bg-white">
                <TradexTvIcon className="h-3.5 w-3.5" size={14} />
              </span>
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/90">TradEx TV</span>
            </span>

            <h3 className="mt-2.5 text-[15.5px] font-bold leading-[1.3] tracking-tight text-white sm:text-[18px]">
              Ethiopia&apos;s Leading Business &amp; Trade Channel
            </h3>
            <p className="mt-1 text-[12px] font-medium text-white/70 sm:text-[13px]">
              Business. Information. Growth.
            </p>

            <Link
              href={TRADEX_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group mt-3.5 inline-flex h-9 w-fit items-center gap-1.5 rounded-xl bg-white px-3.5 text-[12.5px] font-bold text-[#7a121c] shadow-[0_6px_14px_-6px_rgba(0,0,0,0.45)] transition hover:bg-[#fff1f2] active:scale-95"
            >
              Watch now
              <Play className="h-3.5 w-3.5 fill-current transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>

          {/* Video thumbnail: same destination as the button, so it is hidden from assistive tech. */}
          <Link
            href={TRADEX_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-hidden="true"
            tabIndex={-1}
            className="group relative w-[34%] max-w-[150px] shrink-0 overflow-hidden rounded-[18px] bg-black/30 ring-1 ring-white/15 sm:w-[30%] sm:max-w-[220px]"
          >
            <Image
              src="/images/tradex-tv-preview.png"
              alt=""
              fill
              sizes="(max-width: 640px) 140px, 220px"
              className="object-cover object-[50%_40%] transition-transform duration-500 group-hover:scale-105"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent" />
            <span className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-[#7a121c] shadow-[0_6px_18px_rgba(0,0,0,0.35)] ring-4 ring-white/25 transition-transform group-active:scale-90">
              <Play className="ml-0.5 h-4 w-4 fill-current" />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
