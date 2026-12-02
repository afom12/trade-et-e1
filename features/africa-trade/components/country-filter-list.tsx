"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Globe, Search, X } from "lucide-react";
import { CountryFlag } from "@/components/country-flag";

/**
 * Searchable country picker for "Country of Origin". Replaces the long
 * always-open list of 54 rows with one compact button that opens a search
 * box and a short scrollable list. Keyboard: ↑/↓ to move, Enter to choose,
 * Esc to close. Each choice is a server-built link (other filters kept).
 */
export function CountryFilterList({
  countries,
  allHref,
  selected,
  idPrefix,
}: {
  countries: Array<{ code: string; name: string; href: string }>;
  allHref: string;
  selected: string | null;
  idPrefix: string;
}) {
  const router = useRouter();
  const autoId = useId();
  const listId = `${idPrefix}-country-options-${autoId}`;
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [active, setActive] = useState(0);
  const wrapper = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const current = countries.find((country) => country.code === selected) ?? null;

  const visible = useMemo(() => {
    const needle = term.trim().toLowerCase();
    return needle ? countries.filter((country) => country.name.toLowerCase().includes(needle) || country.code === needle) : countries;
  }, [countries, term]);

  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const onPointer = (event: PointerEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  function choose(href: string) {
    setOpen(false);
    setTerm("");
    router.push(href);
  }

  return (
    <div ref={wrapper} className="relative">
      <p className="mb-2 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-slate-700 dark:text-foreground">
        <Globe className="h-3.5 w-3.5 text-[#15803d]" aria-hidden="true" /> Country of Origin ({countries.length})
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => {
            setOpen((value) => !value);
            setActive(0);
          }}
          className={`flex h-9 w-full items-center justify-between gap-2 rounded-lg border px-2.5 text-left text-xs font-bold transition ${
            current
              ? "border-emerald-200 bg-emerald-50 text-[#15803d] dark:border-africa-line dark:bg-africa-soft dark:text-africa-ink"
              : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-border dark:bg-muted dark:text-foreground"
          }`}
        >
          <span className="flex min-w-0 items-center gap-2">
            {current ? (
              <span aria-hidden="true" className="inline-flex">
                <CountryFlag code={current.code} width={18} height={12} className="h-3 w-[18px] shrink-0 rounded-[2px] ring-1 ring-black/5" />
              </span>
            ) : (
              <Globe className="h-3.5 w-3.5 shrink-0 text-[#15803d]" aria-hidden="true" />
            )}
            <span className="truncate">{current ? current.name : `All ${countries.length} countries`}</span>
          </span>
          <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
        {current ? (
          <a
            href={allHref}
            onClick={(event) => {
              event.preventDefault();
              choose(allHref);
            }}
            aria-label={`Clear country filter (${current.name})`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:border-border"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        ) : null}
      </div>

      {/* Opens inline (not as an overlay) so it is never clipped by the scrolling sidebar or sheet. */}
      {open ? (
        <div className="mt-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm dark:border-border dark:bg-card">
          <div className="relative mb-1">
            <label htmlFor={`${listId}-search`} className="sr-only">Search countries</label>
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              ref={input}
              id={`${listId}-search`}
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={visible[active] ? `${listId}-${visible[active].code}` : undefined}
              autoComplete="off"
              value={term}
              onChange={(event) => {
                setTerm(event.target.value);
                setActive(0);
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setActive((index) => Math.min(index + 1, visible.length - 1));
                } else if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setActive((index) => Math.max(index - 1, 0));
                } else if (event.key === "Enter") {
                  event.preventDefault();
                  if (visible[active]) choose(visible[active].href);
                } else if (event.key === "Escape") {
                  event.preventDefault();
                  setOpen(false);
                }
              }}
              placeholder="Type a country…"
              className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-2 text-xs focus:border-[#15803d] focus:bg-white focus:outline-none dark:border-border dark:bg-muted"
            />
          </div>
          <ul id={listId} role="listbox" aria-label="Countries" className="max-h-56 overflow-y-auto">
            {visible.map((country, index) => (
              <li
                key={country.code}
                id={`${listId}-${country.code}`}
                role="option"
                aria-selected={index === active}
                onPointerEnter={() => setActive(index)}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => choose(country.href)}
                className={`flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-xs font-bold ${
                  index === active ? "bg-emerald-50 text-[#15803d] dark:bg-africa-soft dark:text-africa-ink" : "text-slate-600 dark:text-muted-foreground"
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <span aria-hidden="true" className="inline-flex">
                    <CountryFlag code={country.code} width={18} height={12} className="h-3 w-[18px] shrink-0 rounded-[2px] ring-1 ring-black/5" />
                  </span>
                  <span className="truncate">{country.name}</span>
                </span>
                {country.code === selected ? <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
              </li>
            ))}
            {visible.length === 0 ? <li className="py-3 text-center text-[11px] font-semibold text-slate-400">No country matches “{term}”</li> : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
