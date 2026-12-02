"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, Loader2, Search, SlidersHorizontal, X } from "lucide-react";

import {
  activeFilterCount,
  DEFAULT_FILTERS,
  directoryQuery,
  PAGE_SIZES,
  SORT_PRESETS,
  VERIFICATION_STATUSES,
  type DirectoryFilters,
} from "@/lib/company-verification-directory";
import { cn } from "@/lib/utils";
import { STATUS_META } from "./status-meta";

const selectClass =
  "h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 focus:border-[#0b4627] focus:outline-none focus:ring-2 focus:ring-[#0b4627]/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200";

/**
 * One filter row above the directory. Every control writes to the URL (so a
 * view can be bookmarked or shared) and the list re-renders on the server;
 * the current rows stay visible while the next ones load.
 */
export function VerificationFilters({ filters }: { filters: DirectoryFilters }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState(filters.q);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const apply = (overrides: Partial<DirectoryFilters>) =>
    startTransition(() => router.replace(`${pathname}${directoryQuery(filters, overrides)}`, { scroll: false }));

  // Search as you type, after a short pause.
  useEffect(() => {
    if (query.trim() === filters.q) return;
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => apply({ q: query.trim() }), 400);
    return () => {
      if (debounce.current) clearTimeout(debounce.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-run only when the typed text changes
  }, [query]);

  const toggleStatus = (status: (typeof VERIFICATION_STATUSES)[number]) =>
    apply({
      statuses: filters.statuses.includes(status)
        ? filters.statuses.filter((s) => s !== status)
        : [...filters.statuses, status],
    });

  const preset = SORT_PRESETS.find((p) => p.sort === filters.sort && p.dir === filters.dir);
  const count = activeFilterCount(filters);

  return (
    <div className="space-y-3 border-b border-slate-200/80 p-4 dark:border-slate-800">
      {/* Row 1: search, sort, page size */}
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-[220px] flex-1">
          <span className="sr-only">Search companies</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, city, registration or TIN…"
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0b4627] focus:outline-none focus:ring-2 focus:ring-[#0b4627]/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </label>

        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          Sort
          <select
            className={selectClass}
            value={preset?.id ?? "custom"}
            onChange={(e) => {
              const next = SORT_PRESETS.find((p) => p.id === e.target.value);
              if (next) apply({ sort: next.sort, dir: next.dir });
            }}
          >
            {!preset && <option value="custom">Custom (column)</option>}
            {SORT_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          Show
          <select
            className={selectClass}
            value={filters.perPage}
            onChange={(e) => apply({ perPage: Number(e.target.value) as DirectoryFilters["perPage"] })}
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size} per page
              </option>
            ))}
          </select>
        </label>

        {pending && <Loader2 className="h-4 w-4 animate-spin text-[#0b4627]" aria-label="Updating" />}
      </div>

      {/* Row 2: status chips (multi-select) */}
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Status">
        <span className="mr-1 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" /> Status
        </span>
        {VERIFICATION_STATUSES.map((status) => {
          const on = filters.statuses.includes(status);
          const meta = STATUS_META[status];
          return (
            <button
              key={status}
              type="button"
              aria-pressed={on}
              onClick={() => toggleStatus(status)}
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition",
                on
                  ? "border-[#0b4627] bg-[#0b4627] text-white"
                  : "border-slate-200 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:text-slate-300",
              )}
            >
              {on ? <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" /> : <meta.icon className={cn("h-3 w-3", meta.iconClass)} aria-hidden="true" />}
              {meta.label}
            </button>
          );
        })}
      </div>

      {/* Row 3: other filters */}
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Marketplace track" className={selectClass} value={filters.track} onChange={(e) => apply({ track: e.target.value as DirectoryFilters["track"] })}>
          <option value="">All tracks</option>
          <option value="international_b2b">International B2B</option>
          <option value="local_ecommerce">Local</option>
          <option value="global">Global</option>
        </select>
        <select aria-label="Documents" className={selectClass} value={filters.documents} onChange={(e) => apply({ documents: e.target.value as DirectoryFilters["documents"] })}>
          <option value="">Any documents</option>
          <option value="with">Has documents</option>
          <option value="without">No documents</option>
        </select>
        <select aria-label="Lock" className={selectClass} value={filters.lock} onChange={(e) => apply({ lock: e.target.value as DirectoryFilters["lock"] })}>
          <option value="">Locked and active</option>
          <option value="active">Active only</option>
          <option value="locked">Locked only</option>
        </select>
        <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          Submitted
          <input
            type="date"
            aria-label="Submitted from"
            value={filters.from}
            max={filters.to || undefined}
            onChange={(e) => apply({ from: e.target.value })}
            className={selectClass}
          />
          to
          <input
            type="date"
            aria-label="Submitted to"
            value={filters.to}
            min={filters.from || undefined}
            onChange={(e) => apply({ to: e.target.value })}
            className={selectClass}
          />
        </span>
        {count > 0 && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              apply({ ...DEFAULT_FILTERS, sort: filters.sort, dir: filters.dir, perPage: filters.perPage });
            }}
            className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Clear {count} filter{count === 1 ? "" : "s"}
          </button>
        )}
      </div>
    </div>
  );
}
