"use client";

import { FormEvent, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type CompanyVerificationSearchControlsProps = {
  initialQuery: string;
  sort: string;
  dir: string;
};

export function CompanyVerificationSearchControls({ initialQuery, sort, dir }: CompanyVerificationSearchControlsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState(initialQuery);

  function navigate(nextQuery: string) {
    const params = new URLSearchParams({
      page: "1",
      sort,
      dir,
    });

    const trimmed = nextQuery.trim();
    if (trimmed) {
      params.set("q", trimmed);
    }

    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate(query);
  }

  function handleClear() {
    setQuery("");
    navigate("");
  }

  return (
    <form className="flex w-full max-w-sm items-center justify-end gap-2" onSubmit={handleSubmit}>
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input className="pl-9 pr-9" onChange={(event) => setQuery(event.target.value)} placeholder="Search company name..." value={query} />
        {query ? (
          <button
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-white/10 dark:hover:text-slate-200"
            onClick={handleClear}
            type="button"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
      <Button type="submit" variant="outline">
        Search
      </Button>
    </form>
  );
}
