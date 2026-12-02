import Link from "next/link";
import { buildAfricaCatalogHref } from "../lib/catalog-query";
import type { AfricaCatalogQuery } from "../types";

function pageWindow(current: number, total: number): Array<number | "gap"> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: Array<number | "gap"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("gap");
  for (let page = start; page <= end; page += 1) pages.push(page);
  if (end < total - 1) pages.push("gap");
  pages.push(total);
  return pages;
}

const edge =
  "rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-black text-slate-700 shadow-2xs transition hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground";
const disabled = `${edge} pointer-events-none opacity-50`;

/**
 * Pagination in the original catalogue style ("Previous · pages · Next"),
 * rendered as real links so every page is crawlable and works without JS.
 */
export function CatalogPagination({ query, page, totalPages }: { query: AfricaCatalogQuery; page: number; totalPages: number }) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Catalogue pages" className="flex flex-wrap items-center justify-center gap-2 pt-6">
      {page > 1 ? (
        <Link href={buildAfricaCatalogHref(query, { page: page - 1 })} rel="prev" className={edge}>Previous</Link>
      ) : (
        <span aria-disabled="true" className={disabled}>Previous</span>
      )}
      {pageWindow(page, totalPages).map((entry, index) =>
        entry === "gap" ? (
          <span key={`gap-${index}`} className="flex h-9 select-none items-center justify-center px-2 text-xs font-bold text-slate-400" aria-hidden="true">...</span>
        ) : entry === page ? (
          <span key={entry} aria-current="page" className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#15803d] text-xs font-black text-white shadow-md">
            {entry}
          </span>
        ) : (
          <Link
            key={entry}
            href={buildAfricaCatalogHref(query, { page: entry })}
            aria-label={`Page ${entry}`}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-xs font-black text-slate-700 transition hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground"
          >
            {entry}
          </Link>
        ),
      )}
      {page < totalPages ? (
        <Link href={buildAfricaCatalogHref(query, { page: page + 1 })} rel="next" className={edge}>Next</Link>
      ) : (
        <span aria-disabled="true" className={disabled}>Next</span>
      )}
    </nav>
  );
}
