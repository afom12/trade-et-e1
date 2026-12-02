"use client";

import { type ReactNode, useState } from "react";
import Link from "next/link";
import {
  Globe2,
  ShoppingCart,
  Building2,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Zap,
} from "lucide-react";

type TrackTab = "international" | "local";

interface WorkspaceTrackTabsProps {
  /** Content for the International B2B tab */
  internationalContent: ReactNode;
  /** Content for the Local B2B tab */
  localContent: ReactNode;
  /** Default active tab */
  defaultTab?: TrackTab;
  /** Restrict switcher to allowed tracks (e.g. only local for Ethiopia) */
  allowedTracks?: TrackTab[];
}

/**
 * A clean, attractive tab switcher for International B2B vs Local B2B
 * content within the seller dashboard pages. Uses inline tab UI to avoid
 * adding routing complexity.
 */
export function WorkspaceTrackTabs({
  internationalContent,
  localContent,
  defaultTab = "international",
  allowedTracks,
}: WorkspaceTrackTabsProps) {
  const effectiveDefault = allowedTracks && allowedTracks.length === 1 ? allowedTracks[0] : defaultTab;
  const [activeTab, setActiveTab] = useState<TrackTab>(() => {
    if (allowedTracks && allowedTracks.length === 1) return allowedTracks[0];
    if (typeof window !== "undefined") {
      const urlTab = new URLSearchParams(window.location.search).get("tab");
      if ((urlTab === "local" || urlTab === "international") && (!allowedTracks || allowedTracks.includes(urlTab))) {
        return urlTab;
      }
    }
    return effectiveDefault;
  });

  const selectTab = (tab: TrackTab) => {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.replaceState(null, "", url.toString());
    }
  };

  if (allowedTracks && allowedTracks.length === 1) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <div className="min-h-0">
          {allowedTracks[0] === "international" && internationalContent}
          {allowedTracks[0] === "local" && localContent}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* ── Tab Switcher Bar ── */}
      <div className="flex items-center gap-1 rounded-xl border border-slate-200/90 bg-slate-100/90 p-1 sm:gap-1.5 sm:rounded-2xl sm:p-1.5 dark:border-white/10 dark:bg-slate-900/70 shadow-2xs backdrop-blur-xs">
        <button
          type="button"
          onClick={() => selectTab("international")}
          className={`group relative flex flex-1 items-center justify-center gap-2 rounded-lg px-3 sm:rounded-xl sm:px-4 py-2 sm:py-2.5 text-xs font-bold transition-all duration-200 select-none active:scale-[0.99] ${
            activeTab === "international"
              ? "bg-white text-emerald-800 shadow-xs ring-1 ring-emerald-300/80 dark:bg-slate-800 dark:text-emerald-300 dark:ring-emerald-700/60"
              : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-white/40 dark:hover:bg-white/5"
          }`}
        >
          <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg transition-colors ${
            activeTab === "international"
              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400"
              : "text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300"
          }`}>
            <Globe2 className="h-3.5 w-3.5" />
          </div>
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="hidden sm:inline truncate">International B2B</span>
            <span className="sm:hidden truncate">Int&apos;l B2B</span>
            <span className="hidden md:inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200/60 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/40">
              Export
            </span>
          </div>
          {activeTab === "international" && (
            <span className="hidden h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500 sm:inline-block ring-2 ring-emerald-200 dark:ring-emerald-950" />
          )}
        </button>

        <button
          type="button"
          onClick={() => selectTab("local")}
          className={`group relative flex flex-1 items-center justify-center gap-2 rounded-lg px-3 sm:rounded-xl sm:px-4 py-2 sm:py-2.5 text-xs font-bold transition-all duration-200 select-none active:scale-[0.99] ${
            activeTab === "local"
              ? "bg-white text-blue-800 shadow-xs ring-1 ring-blue-300/80 dark:bg-slate-800 dark:text-blue-300 dark:ring-blue-700/60"
              : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-white/40 dark:hover:bg-white/5"
          }`}
        >
          <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg transition-colors ${
            activeTab === "local"
              ? "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400"
              : "text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300"
          }`}>
            <ShoppingCart className="h-3.5 w-3.5" />
          </div>
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="hidden sm:inline truncate">Local B2B Wholesale</span>
            <span className="sm:hidden truncate">Local B2B</span>
            <span className="hidden md:inline-flex rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 border border-blue-200/60 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/40">
              ETB Birr
            </span>
          </div>
          {activeTab === "local" && (
            <span className="hidden h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500 sm:inline-block ring-2 ring-blue-200 dark:ring-blue-950" />
          )}
        </button>
      </div>

      {/* ── Tab Content ── */}
      <div className="min-h-0">
        {activeTab === "international" && internationalContent}
        {activeTab === "local" && localContent}
      </div>
    </div>
  );
}

/**
 * Prompt shown when the user has no Local B2B company registered.
 * Guides them to register one without disrupting their current workflow.
 */
export function LocalB2BSetupPrompt() {
  return (
    <div className="flex items-center justify-center py-12 px-4">
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-blue-200/80 bg-gradient-to-b from-white via-blue-50/40 to-slate-50 p-6 sm:p-8 text-center shadow-xl dark:border-blue-800/40 dark:from-slate-950 dark:via-blue-950/20 dark:to-slate-950">
        {/* Ambient top glow */}
        <div className="pointer-events-none absolute -top-16 left-1/2 h-36 w-72 -translate-x-1/2 rounded-full bg-gradient-to-r from-blue-400/20 via-indigo-400/20 to-teal-400/20 blur-2xl" />

        {/* Floating badge */}
        <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50/80 px-3 py-1 text-[11px] font-bold text-blue-700 dark:border-blue-800/50 dark:bg-blue-950/50 dark:text-blue-300 shadow-2xs">
          <Sparkles className="h-3 w-3 text-blue-500" />
          Domestic Channel
        </div>

        {/* Icon */}
        <div className="mx-auto mt-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/30">
          <Building2 className="h-7 w-7" />
        </div>

        <h3 className="mt-4 text-xl font-black tracking-tight text-slate-950 dark:text-white">
          Expand into Local B2B Wholesale
        </h3>
        <p className="mx-auto mt-2 max-w-md text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Reach thousands of domestic Ethiopian retailers, distributors, and buyers trading directly in ETB Birr.
        </p>

        {/* Value props */}
        <div className="my-5 grid grid-cols-1 sm:grid-cols-3 gap-2 text-left">
          <div className="rounded-xl border border-blue-100 bg-white/80 p-2.5 dark:border-blue-900/40 dark:bg-slate-900/60 shadow-2xs">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <CheckCircle2 className="h-3.5 w-3.5 text-blue-600 shrink-0" />
              <span>ETB Pricing</span>
            </div>
            <p className="mt-1 text-[10px] text-slate-500 leading-tight">
              Domestic wholesale catalog
            </p>
          </div>
          <div className="rounded-xl border border-blue-100 bg-white/80 p-2.5 dark:border-blue-900/40 dark:bg-slate-900/60 shadow-2xs">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <Zap className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              <span>Direct Leads</span>
            </div>
            <p className="mt-1 text-[10px] text-slate-500 leading-tight">
              Local sourcing requests
            </p>
          </div>
          <div className="rounded-xl border border-blue-100 bg-white/80 p-2.5 dark:border-blue-900/40 dark:bg-slate-900/60 shadow-2xs">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <Building2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span>Unified Admin</span>
            </div>
            <p className="mt-1 text-[10px] text-slate-500 leading-tight">
              1-click toggle in workspace
            </p>
          </div>
        </div>

        {/* CTA Button */}
        <Link
          href="/mydashboard?register=local"
          className="group inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 text-xs sm:text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition-all duration-150 hover:from-blue-700 hover:to-indigo-700 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          <span>Register Local B2B Company</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
        </Link>
        <p className="mt-2.5 text-[10px] text-slate-400">
          Takes less than 2 minutes • Switch between tracks anytime
        </p>
      </div>
    </div>
  );
}
