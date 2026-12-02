"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowUpRight, BadgeCheck, Building2, Layers, Loader2, Search, X } from "lucide-react";
import { CountryFlag } from "@/components/country-flag";
import { highlightRanges, prepareQuery } from "../lib/fuzzy";
import type { SuggestionResult } from "../lib/index-search";
import { sampleImageFor } from "../lib/sample-image";

type Option =
  | { kind: "product"; id: string; label: string; href: string; thumb: string | null; meta: string; countryCode: string; isSample: boolean }
  | { kind: "phrase"; id: string; label: string; href: string }
  | { kind: "category"; id: string; label: string; href: string; count: number }
  | { kind: "supplier"; id: string; label: string; href: string; verified: boolean; count: number }
  | { kind: "all"; id: string; label: string; href: string };

const DEBOUNCE_MS = 180;

function Highlighted({ text, query }: { text: string; query: string }) {
  const ranges = useMemo(() => highlightRanges(text, prepareQuery(query)), [text, query]);
  if (!ranges.length) return <>{text}</>;
  const parts: React.ReactNode[] = [];
  let cursor = 0;
  ranges.forEach(([start, end], index) => {
    if (start > cursor) parts.push(text.slice(cursor, start));
    parts.push(
      <mark key={index} className="rounded-sm bg-transparent font-black text-[#15803d] dark:text-africa-ink">
        {text.slice(start, end)}
      </mark>,
    );
    cursor = end;
  });
  if (cursor < text.length) parts.push(text.slice(cursor));
  return <>{parts}</>;
}

/**
 * Africa Trade search box with suggestions (WAI-ARIA combobox pattern).
 *  - Debounced requests; each new request aborts the previous one and a
 *    sequence number discards stale responses, so older results can never
 *    overwrite newer ones.
 *  - ↑/↓ move, Enter opens the highlighted suggestion (or searches), Esc
 *    closes, Home/End jump; mouse and touch work the same way.
 *  - Without JavaScript it is still a plain GET search form.
 */
export function SearchAutocomplete({
  defaultValue = "",
  category = null,
  country = null,
  view = null,
  id: idProp,
  variant = "toolbar",
  placeholder = "Search African products...",
}: {
  defaultValue?: string;
  category?: string | null;
  country?: string | null;
  view?: string | null;
  id?: string;
  variant?: "toolbar" | "hero";
  placeholder?: string;
}) {
  const router = useRouter();
  const autoId = useId();
  const id = idProp ?? `africa-search-${autoId}`;
  const listId = `${id}-listbox`;
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [data, setData] = useState<SuggestionResult | null>(null);
  const [active, setActive] = useState(-1);
  const sequence = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const wrapper = useRef<HTMLDivElement>(null);

  const scopeParams = useMemo(() => {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (country) params.set("country", country);
    return params;
  }, [category, country]);

  const resultsHref = (q: string) => {
    const params = new URLSearchParams(scopeParams);
    if (q.trim()) params.set("q", q.trim());
    if (view === "list") params.set("view", "list");
    const search = params.toString();
    return `/marketplace/africa/products${search ? `?${search}` : ""}`;
  };

  // Debounced fetch with abort + sequence guard.
  useEffect(() => {
    const q = value.trim();
    if (q.length < 2) {
      controller.current?.abort();
      return;
    }
    const timer = window.setTimeout(async () => {
      controller.current?.abort();
      const abort = new AbortController();
      controller.current = abort;
      const mine = ++sequence.current;
      setLoading(true);
      setFailed(false);
      try {
        const params = new URLSearchParams(scopeParams);
        params.set("q", q);
        const response = await fetch(`/api/africa-trade/search/suggest?${params}`, { signal: abort.signal });
        if (!response.ok) throw new Error(String(response.status));
        const body = (await response.json()) as SuggestionResult;
        if (mine === sequence.current) {
          setData(body);
          setActive(-1);
        }
      } catch (error) {
        if ((error as Error).name !== "AbortError" && mine === sequence.current) setFailed(true);
      } finally {
        if (mine === sequence.current) setLoading(false);
      }
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [value, scopeParams]);

  // Close when focus or a click leaves the widget.
  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, []);

  const q = value.trim();
  const showData = q.length >= 2 && data && data.query.trim().toLowerCase() === q.toLowerCase() ? data : null;

  const options: Option[] = useMemo(() => {
    if (!showData) return [];
    const list: Option[] = [];
    for (const product of showData.products) {
      list.push({
        kind: "product",
        id: `p-${product.id}`,
        label: product.title,
        href: product.href,
        // Tiny thumbnail: a stand-in photo when the listing has none (the result page labels it).
        thumb: product.thumb ?? sampleImageFor(product.title, product.categoryKey),
        meta: product.isSample ? `${product.categoryLabel} · sample listing` : product.categoryLabel,
        countryCode: product.countryCode,
        isSample: product.isSample,
      });
    }
    for (const phrase of showData.phrases) list.push({ kind: "phrase", id: `s-${phrase}`, label: phrase, href: resultsHref(phrase) });
    for (const item of showData.categories) {
      const params = new URLSearchParams(scopeParams);
      params.set("category", item.key);
      list.push({ kind: "category", id: `c-${item.key}`, label: item.label, href: `/marketplace/africa/products?${params}`, count: item.count });
    }
    for (const supplier of showData.suppliers) {
      list.push({ kind: "supplier", id: `v-${supplier.id}`, label: supplier.name, href: `/marketplace/africa/products?supplier=${encodeURIComponent(supplier.id)}`, verified: supplier.verified, count: supplier.count });
    }
    list.push({ kind: "all", id: "all", label: `View all results for “${q}”`, href: resultsHref(q) });
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showData, scopeParams, q, view]);

  const expanded = open && q.length >= 2 && (options.length > 0 || loading || failed || Boolean(showData));
  const activeOption = active >= 0 ? options[active] : null;

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((index) => (options.length ? (index + 1) % options.length : -1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (options.length ? (index <= 0 ? options.length - 1 : index - 1) : -1));
    } else if (event.key === "Home" && expanded && options.length) {
      event.preventDefault();
      setActive(0);
    } else if (event.key === "End" && expanded && options.length) {
      event.preventDefault();
      setActive(options.length - 1);
    } else if (event.key === "Escape") {
      if (expanded) {
        event.preventDefault();
        setOpen(false);
        setActive(-1);
      } else if (value) {
        setValue("");
      }
    } else if (event.key === "Enter") {
      event.preventDefault();
      go(activeOption ? activeOption.href : resultsHref(value));
    }
  }

  const hero = variant === "hero";
  const groups: Array<{ kind: Option["kind"]; title: string | null }> = [
    { kind: "product", title: "Products" },
    { kind: "phrase", title: "Searches" },
    { kind: "category", title: "Categories" },
    { kind: "supplier", title: "Suppliers" },
    { kind: "all", title: null },
  ];

  return (
    <div ref={wrapper} className="relative w-full">
      <form
        role="search"
        action="/marketplace/africa/products"
        method="get"
        onSubmit={(event) => {
          event.preventDefault();
          go(activeOption ? activeOption.href : resultsHref(value));
        }}
        className={hero ? "flex rounded-xl bg-white p-1.5 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.6)]" : "relative"}
      >
        {category ? <input type="hidden" name="category" value={category} /> : null}
        {country ? <input type="hidden" name="country" value={country} /> : null}
        <label htmlFor={id} className="sr-only">Search Africa Trade products, categories and suppliers</label>
        <div className="relative flex-1">
          <Search className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-slate-400 ${hero ? "left-3.5 h-5 w-5" : "left-3 h-4 w-4"}`} aria-hidden="true" />
          <input
            id={id}
            name="q"
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={expanded}
            aria-controls={listId}
            aria-activedescendant={activeOption ? `${id}-opt-${active}` : undefined}
            autoComplete="off"
            enterKeyHint="search"
            spellCheck={false}
            maxLength={100}
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            className={
              hero
                ? "h-12 w-full rounded-lg bg-white pl-11 pr-10 text-base text-[#11181c] placeholder:text-[#8e9893] focus:outline-none"
                : "h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-9 text-xs transition focus:border-[#15803d] focus:bg-white focus:outline-none dark:border-border dark:bg-muted"
            }
          />
          <span className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1">
            {loading ? <Loader2 className="h-4 w-4 animate-spin text-slate-400" aria-label="Searching" /> : null}
            {value && !loading ? (
              <button
                type="button"
                onClick={() => {
                  setValue("");
                  setData(null);
                  setActive(-1);
                  document.getElementById(id)?.focus();
                }}
                aria-label="Clear search"
                className="rounded p-0.5 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </span>
        </div>
        {hero ? (
          <button type="submit" className="h-12 shrink-0 rounded-lg bg-[#144f33] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#0f3d27]">
            Search
          </button>
        ) : null}
      </form>

      <div
        id={listId}
        role="listbox"
        aria-label="Search suggestions"
        hidden={!expanded}
        className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-[min(70vh,26rem)] min-w-[18rem] overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 text-left shadow-[0_18px_40px_-12px_rgba(15,23,42,0.35)] dark:border-border dark:bg-card"
      >
        {failed && !showData ? <p className="px-3 py-3 text-xs text-slate-500">Suggestions are unavailable. Press Enter to search.</p> : null}
        {loading && !showData ? <p className="px-3 py-3 text-xs text-slate-500">Searching…</p> : null}
        {showData && showData.totalMatches === 0 ? (
          <p className="px-3 pb-1 pt-2 text-xs text-slate-500">
            No products match “{q}”. Try a shorter or different word, or browse a category.
          </p>
        ) : null}
        {groups.map((group) => {
          const groupOptions = options.map((option, index) => ({ option, index })).filter(({ option }) => option.kind === group.kind);
          if (!groupOptions.length) return null;
          return (
            <div key={group.kind} role="presentation" className={group.kind === "all" ? "mt-1 border-t border-slate-100 pt-1 dark:border-border" : ""}>
              {group.title ? (
                <p role="presentation" className="px-2.5 pb-1 pt-2 text-[10px] font-black uppercase tracking-wider text-slate-400">
                  {group.title}
                  {group.kind === "product" && showData ? ` · ${showData.totalMatches} match${showData.totalMatches === 1 ? "" : "es"}` : ""}
                </p>
              ) : null}
              {groupOptions.map(({ option, index }) => (
                <div
                  key={option.id}
                  id={`${id}-opt-${index}`}
                  role="option"
                  aria-selected={index === active}
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={() => go(option.href)}
                  onPointerEnter={() => setActive(index)}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs ${index === active ? "bg-emerald-50 dark:bg-africa-soft" : ""}`}
                >
                  {option.kind === "product" ? (
                    <>
                      <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-md border border-slate-100 bg-slate-50">
                        {option.thumb ? <Image src={option.thumb} alt="" fill sizes="36px" className="object-cover" /> : null}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-slate-800 dark:text-foreground">
                          <Highlighted text={option.label} query={q} />
                        </span>
                        <span className="flex items-center gap-1.5 truncate text-[11px] text-slate-500">
                          {option.countryCode ? (
                            <span aria-hidden="true" className="inline-flex">
                              <CountryFlag code={option.countryCode} width={14} height={10} className="h-2.5 w-3.5 rounded-[1px]" />
                            </span>
                          ) : null}
                          {option.meta}
                        </span>
                      </span>
                    </>
                  ) : option.kind === "phrase" ? (
                    <>
                      <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <span className="flex-1 truncate text-slate-700 dark:text-foreground"><Highlighted text={option.label} query={q} /></span>
                    </>
                  ) : option.kind === "category" ? (
                    <>
                      <Layers className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <span className="flex-1 truncate font-medium text-slate-700 dark:text-foreground">{option.label}</span>
                      {option.count ? <span className="text-[10px] font-bold text-slate-400">{option.count}</span> : null}
                    </>
                  ) : option.kind === "supplier" ? (
                    <>
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <span className="flex-1 truncate font-medium text-slate-700 dark:text-foreground"><Highlighted text={option.label} query={q} /></span>
                      {option.verified ? (
                        <span className="flex items-center gap-0.5 text-[10px] font-bold text-[#15803d]">
                          <BadgeCheck className="h-3 w-3" aria-hidden="true" /> Verified
                        </span>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#15803d]" aria-hidden="true" />
                      <span className="flex-1 truncate font-bold text-[#15803d] dark:text-africa-ink">{option.label}</span>
                    </>
                  )}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
