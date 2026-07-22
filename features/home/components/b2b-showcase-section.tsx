import Image from "next/image";
import Link from "next/link";
import { Building2, Globe, ShieldCheck, Sparkles, ArrowRight } from "lucide-react";
import { FEATURED_PRODUCTS_DATABASE } from "@/features/marketplaces/data/b2b-products";

export function B2BShowcaseSection() {
  return (
    <section className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-10">
      <div className="rounded-2xl border border-slate-200 bg-slate-950 p-5 sm:p-6 lg:p-8 overflow-hidden relative">
        {/* Header */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/15 border border-teal-400/30 text-[#2dd4bf] text-[10px] font-extrabold uppercase tracking-widest">
              <Globe className="h-3 w-3" />
              Global B2B Trade
            </div>
            <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
              Featured B2B Wholesale Deals
            </h2>
            <p className="text-xs text-slate-400 max-w-lg">
              Source bulk commodities, machinery, and industrial supplies directly from verified exporters and manufacturers worldwide.
            </p>
          </div>

          <Link
            href="/marketplace/b2b"
            className="inline-flex items-center gap-1.5 self-start sm:self-center px-4 py-2 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-bold shadow-md transition whitespace-nowrap"
          >
            Explore B2B Marketplace <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Horizontal Scrolling Product Strip */}
        <div className="relative z-10 flex gap-3.5 overflow-x-auto pb-2 snap-x snap-mandatory scroll-smooth no-scrollbar" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
          {FEATURED_PRODUCTS_DATABASE.map((prod) => (
            <Link
              key={prod.id}
              href={`/marketplace/b2b/product/${prod.id}`}
              className="group flex-shrink-0 w-[190px] sm:w-[210px] snap-start rounded-2xl bg-white border border-slate-800/60 hover:border-teal-400/60 shadow-md transition-all duration-300 overflow-hidden"
            >
              <div className="relative w-full h-28 bg-slate-50">
                <Image
                  src={prod.image}
                  alt={prod.title}
                  fill
                  className="object-contain p-3 group-hover:scale-105 transition duration-300"
                  sizes="210px"
                />
                {prod.badge && (
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#0d9488] text-white text-[9px] font-bold">
                    {prod.badge}
                  </span>
                )}
              </div>

              <div className="p-3 space-y-1">
                <span className="text-[9px] font-extrabold uppercase tracking-wider text-emerald-700">
                  {prod.category}
                </span>
                <h3 className="text-xs font-bold text-slate-900 line-clamp-1 leading-tight group-hover:text-[#0d9488] transition">
                  {prod.title}
                </h3>
                <p className="text-[10px] text-slate-400 font-medium truncate flex items-center gap-1">
                  <Building2 className="h-2.5 w-2.5 shrink-0" /> {prod.supplier}
                </p>
                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-xs font-extrabold text-slate-900">{prod.price}</span>
                  <span className="text-[9px] font-semibold text-slate-500">{prod.moq}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Trust Strip */}
        <div className="relative z-10 mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] text-slate-400 font-semibold">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#2dd4bf]" /> Verified Suppliers Only
          </span>
          <span className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#2dd4bf]" /> AI Smart Supplier Matching
          </span>
          <span className="flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5 text-[#2dd4bf]" /> Trade Assurance in 200+ Countries
          </span>
        </div>
      </div>
    </section>
  );
}
