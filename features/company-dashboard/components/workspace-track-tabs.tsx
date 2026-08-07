"use client";

import { type ReactNode, useState } from "react";
import Link from "next/link";
import { Globe2, ShoppingCart, Building2 } from "lucide-react";

type TrackTab = "international" | "local";

interface WorkspaceTrackTabsProps {
  /** Content for the International B2B tab */
  internationalContent: ReactNode;
  /** Content for the Local B2B tab */
  localContent: ReactNode;
  /** Default active tab */
  defaultTab?: TrackTab;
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
}: WorkspaceTrackTabsProps) {
  const [activeTab, setActiveTab] = useState<TrackTab>(() => {
    if (typeof window !== "undefined") {
      const urlTab = new URLSearchParams(window.location.search).get("tab");
      if (urlTab === "local" || urlTab === "international") return urlTab;
    }
    return defaultTab;
  });

  const selectTab = (tab: TrackTab) => {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.replaceState(null, "", url.toString());
    }
  };

  return (
    <div className="space-y-0">
      {/* ── Tab Switcher Bar ── */}
      <div className="flex items-center gap-1 rounded-xl bg-slate-100/80 p-1 dark:bg-slate-800/60">
        <button
          onClick={() => selectTab("international")}
          className={`group relative flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition-all duration-200 ${
            activeTab === "international"
              ? "bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-200/60 dark:bg-slate-900 dark:text-emerald-300 dark:ring-emerald-800/40"
              : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          <Globe2 className={`h-3.5 w-3.5 transition-colors ${activeTab === "international" ? "text-emerald-600 dark:text-emerald-400" : ""}`} />
          <span className="hidden sm:inline">International B2B</span>
          <span className="sm:hidden">Int&apos;l B2B</span>
          {activeTab === "international" && (
            <span className="absolute -top-1 right-2 h-1.5 w-1.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
          )}
        </button>

        <button
          onClick={() => selectTab("local")}
          className={`group relative flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition-all duration-200 ${
            activeTab === "local"
              ? "bg-white text-blue-700 shadow-sm ring-1 ring-blue-200/60 dark:bg-slate-900 dark:text-blue-300 dark:ring-blue-800/40"
              : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          <ShoppingCart className={`h-3.5 w-3.5 transition-colors ${activeTab === "local" ? "text-blue-600 dark:text-blue-400" : ""}`} />
          <span className="hidden sm:inline">Local B2B Wholesale</span>
          <span className="sm:hidden">Local B2B</span>
          {activeTab === "local" && (
            <span className="absolute -top-1 right-2 h-1.5 w-1.5 rounded-full bg-blue-500 ring-2 ring-white dark:ring-slate-900" />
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
    <div className="flex items-center justify-center py-16 px-4">
      <div className="w-full max-w-md rounded-2xl border border-blue-200/70 bg-gradient-to-br from-white via-blue-50/50 to-slate-50 p-8 text-center shadow-lg dark:border-blue-800/40 dark:from-slate-950 dark:via-blue-950/20 dark:to-slate-950">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
          <Building2 className="h-7 w-7" />
        </div>
        <h3 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-white">
          Register a Local B2B Company
        </h3>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          To post products and manage leads on the Local B2B Wholesale marketplace, register a company under the <strong>Local E-Commerce</strong> business track.
        </p>
        <Link
          href="/mydashboard?register=local"
          className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white shadow-md shadow-blue-600/15 transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          <Building2 className="h-4 w-4" />
          Register Local B2B Company
        </Link>
      </div>
    </div>
  );
}
