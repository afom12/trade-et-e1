"use client";

import {
  ArrowRight,
  Check,
  AlertTriangle,
} from "lucide-react";

export function ConsultancyHero() {
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const warningPlanks = [
    "WRONG SUPPLIER",
    "CUSTOMS PROBLEMS",
    "POOR PRODUCT QUALITY / LOST INVESTMENT",
    "NO BUYERS",
    "BUSINESS FAILURE",
  ];

  const valueBadges = [
    "Reduce Risk & Avoid Losses",
    "Make Informed Decisions",
    "Access Global Opportunities",
    "Expert Support at Every Step",
    "From Ideas to Real Results",
  ];

  return (
    <section className="relative bg-slate-50/50 dark:bg-slate-950">
      {/* ── Main Curved Deep Navy Hero Billboard (Matching Reference Design) ── */}
      <div className="relative bg-gradient-to-b from-[#05152d] via-[#0a2044] to-[#0c244b] text-white rounded-b-[2.25rem] sm:rounded-b-[3.25rem] shadow-xl overflow-hidden pt-8 sm:pt-14 pb-12 sm:pb-16 px-4 sm:px-6 lg:px-10 font-sans">
        {/* Stylized background Africa continent network nodes & trade routes */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden select-none opacity-40 mix-blend-screen">
          <svg
            viewBox="0 0 800 600"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full object-cover"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <radialGradient id="nodeGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.7" />
                <stop offset="50%" stopColor="#fbbf24" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.2" />
              </linearGradient>
            </defs>

            {/* Dotted Africa outline representation */}
            <path
              d="M 380 140 C 440 130 520 150 560 200 C 600 240 620 280 610 330 C 590 400 520 480 470 540 C 440 520 420 470 390 440 C 350 410 320 370 300 320 C 290 270 320 210 350 170 Z"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="1"
              strokeDasharray="4 6"
              opacity="0.25"
            />

            {/* Glowing trade route lines */}
            <path
              d="M 410 160 L 530 210 L 580 300 L 500 420 L 440 500 L 370 390 L 330 280 Z"
              stroke="url(#lineGrad)"
              strokeWidth="1.2"
              strokeDasharray="3 4"
            />
            <path d="M 410 160 L 500 280 L 580 300" stroke="url(#lineGrad)" strokeWidth="1.4" />
            <path d="M 330 280 L 500 280 L 500 420" stroke="url(#lineGrad)" strokeWidth="1.4" />
            <path d="M 530 210 L 440 500" stroke="url(#lineGrad)" strokeWidth="0.8" strokeDasharray="2 4" />
            <path d="M 500 280 L 670 240" stroke="url(#lineGrad)" strokeWidth="1" strokeDasharray="3 3" />
            <path d="M 500 280 L 260 260" stroke="url(#lineGrad)" strokeWidth="1" strokeDasharray="3 3" />

            {/* Glowing constellation nodes */}
            <circle cx="500" cy="280" r="24" fill="url(#nodeGlow)" opacity="0.6" />
            <circle cx="500" cy="280" r="5" fill="#f59e0b" />
            <circle cx="500" cy="280" r="2" fill="#ffffff" />
            <circle cx="410" cy="160" r="3.5" fill="#fbbf24" />
            <circle cx="530" cy="210" r="4" fill="#fbbf24" />
            <circle cx="580" cy="300" r="4.5" fill="#f59e0b" />
            <circle cx="500" cy="420" r="3.5" fill="#fbbf24" />
            <circle cx="440" cy="500" r="3.5" fill="#f59e0b" />
            <circle cx="370" cy="390" r="3" fill="#38bdf8" />
            <circle cx="330" cy="280" r="3.5" fill="#38bdf8" />
            <circle cx="670" cy="240" r="3" fill="#f59e0b" />
            <circle cx="260" cy="260" r="3" fill="#38bdf8" />
          </svg>
        </div>

        {/* ── Centered Content Container ── */}
        <div className="relative mx-auto max-w-3xl text-center space-y-5 sm:space-y-6">
          {/* Top Pill Tag: Outlined in Gold (Exact Match from Reference) */}
          <div className="flex justify-center">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#f59e0b]/60 bg-[#f59e0b]/10 backdrop-blur-xs text-[#f59e0b] text-[11px] sm:text-xs font-semibold tracking-wider uppercase shadow-xs">
              BUSINESS & TRADE CONSULTANCY
            </div>
          </div>

          {/* Main Headline (Keep existing text, formatted with Reference Typography) */}
          <div className="space-y-1">
            <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-white leading-[1.15]">
              Make Smart Decisions <span className="text-[#f59e0b]">Today.</span>
              <br />
              Avoid Costly Mistakes <span className="text-[#f59e0b]">Tomorrow.</span>
            </h1>
          </div>

          {/* Subtitle Paragraph (Retains exact required text) */}
          <p className="text-sm sm:text-base text-slate-200 max-w-xl mx-auto leading-relaxed">
            Get expert consultancy before you{" "}
            <span className="text-white font-semibold underline decoration-[#f59e0b]/70">
              INVEST, IMPORT, EXPORT or EXPAND.
            </span>
          </p>

          {/* Value Badges with Yellow Checkmark Circles & Dividers */}
          <div className="flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-4 gap-y-2 text-xs text-slate-200 pt-1">
            {valueBadges.map((badge, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <div className="w-4 h-4 rounded-full bg-[#f59e0b] text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </div>
                <span className="font-medium text-slate-100">{badge}</span>
                {idx < valueBadges.length - 1 && (
                  <span className="hidden sm:inline-block ml-3 text-white/20">|</span>
                )}
              </div>
            ))}
          </div>

          {/* Dual Action Buttons (Exact visual styling from reference image) */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2 max-w-md sm:max-w-lg mx-auto">
            {/* Primary Gold CTA */}
            <button
              type="button"
              onClick={() => scrollTo("consultancy-packages")}
              className="w-full sm:w-auto flex-1 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#f59e0b] to-[#d97706] hover:from-[#d97706] hover:to-[#b45309] text-slate-950 font-bold text-sm shadow-lg hover:shadow-xl transition-all active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Explore Consultancy Packages</span>
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>

            {/* Secondary Outlined CTA */}
            <button
              type="button"
              onClick={() => scrollTo("consultancy-packages")}
              className="w-full sm:w-auto flex-1 px-6 py-3.5 rounded-xl border border-white/25 hover:border-white/40 bg-white/5 hover:bg-white/10 text-white font-semibold text-sm transition-all active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Talk to an Expert</span>
            </button>
          </div>

          {/* Reassurance Tagline under Buttons */}
          <p className="text-xs text-slate-300 font-medium">
            Clear advice. Better decisions. Lower risk.
          </p>

          {/* ── Protection from Costly Mistakes Ribbon (Retains all warning planks) ── */}
          <div className="pt-4 border-t border-white/10 max-w-2xl mx-auto space-y-2.5">
            <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-amber-300/90 font-medium">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Protect your business & investment from:</span>
              <div className="inline-block bg-rose-600 text-white font-semibold text-[10px] px-2.5 py-0.5 rounded-full shadow-xs">
                DON&apos;T GO THROUGH THIS ALONE!
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {warningPlanks.map((plank, i) => (
                <span
                  key={i}
                  className="text-[10px] sm:text-[11px] font-medium px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-400/25 text-amber-200"
                >
                  {plank}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

