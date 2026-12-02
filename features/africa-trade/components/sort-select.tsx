"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/**
 * Sort control (original catalogue style) that applies immediately. Each
 * option carries its full catalogue URL built on the server, so the current
 * filters are kept.
 */
export function SortSelect({ value, options }: { value: string; options: Array<{ value: string; label: string; href: string }> }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex items-center gap-2" aria-busy={pending}>
      <label htmlFor="africa-sort" className="hidden text-xs font-bold text-slate-400 sm:inline">Sort By:</label>
      <select
        id="africa-sort"
        value={value}
        onChange={(event) => {
          const option = options.find((item) => item.value === event.target.value);
          if (option) startTransition(() => router.push(option.href));
        }}
        className={`rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 transition focus:border-[#15803d] focus:outline-none dark:border-border dark:bg-muted dark:text-foreground ${pending ? "opacity-60" : ""}`}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </div>
  );
}
