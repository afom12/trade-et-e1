"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type SearchResults = {
  companies: { id: string; displayName: string; legalName: string }[];
  users: { id: string; name: string; email: string }[];
  leads: { id: string; name: string; itemRequested: string }[];
};

const EMPTY_RESULTS: SearchResults = { companies: [], users: [], leads: [] };

export function AdminSearchPopover() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults>(EMPTY_RESULTS);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.trim().length < 2) {
      setResults(EMPTY_RESULTS);
      return;
    }
    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const response = await fetch(`/api/admin/search?q=${encodeURIComponent(query.trim())}`);
        if (response.ok) setResults(await response.json());
      } catch {
        // Leave the last-known results in place if a debounce tick fails.
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  const go = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  const hasResults = results.companies.length > 0 || results.users.length > 0 || results.leads.length > 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex h-8.5 w-8.5 items-center justify-center rounded-full bg-white border border-slate-200/80 text-slate-600 shadow-2xs hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300 transition-colors"
          aria-label="Search companies, users, or leads"
        >
          <Search className="h-4 w-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b border-slate-100 p-2.5 dark:border-white/10">
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search companies, users, leads..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 outline-none placeholder:text-slate-400 focus:border-[#0b4627] dark:border-white/10 dark:bg-white/5 dark:text-slate-100"
          />
        </div>
        <div className="max-h-96 overflow-y-auto">
          {query.trim().length < 2 ? (
            <p className="px-3.5 py-8 text-center text-xs font-medium text-slate-400">
              Type at least 2 characters to search.
            </p>
          ) : loading ? (
            <p className="px-3.5 py-8 text-center text-xs font-medium text-slate-400">Searching...</p>
          ) : !hasResults ? (
            <p className="px-3.5 py-8 text-center text-xs font-medium text-slate-400">No matches found.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {results.companies.length > 0 && (
                <ResultGroup label="Companies">
                  {results.companies.map((c) => (
                    <ResultRow
                      key={c.id}
                      title={c.displayName || c.legalName}
                      subtitle={c.legalName}
                      onClick={() => go(`/dashboard/company-verifications/${c.id}`)}
                    />
                  ))}
                </ResultGroup>
              )}
              {results.users.length > 0 && (
                <ResultGroup label="Users">
                  {results.users.map((u) => (
                    <ResultRow
                      key={u.id}
                      title={u.name}
                      subtitle={u.email}
                      onClick={() => go(`/dashboard/users?q=${encodeURIComponent(u.email)}`)}
                    />
                  ))}
                </ResultGroup>
              )}
              {results.leads.length > 0 && (
                <ResultGroup label="Leads">
                  {results.leads.map((l) => (
                    <ResultRow
                      key={l.id}
                      title={l.name}
                      subtitle={l.itemRequested}
                      onClick={() => go(`/dashboard/leads?q=${encodeURIComponent(l.name)}`)}
                    />
                  ))}
                </ResultGroup>
              )}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function ResultGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="px-3.5 pt-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
      <div className="pb-1.5">{children}</div>
    </div>
  );
}

function ResultRow({ title, subtitle, onClick }: { title: string; subtitle: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full flex-col items-start px-3.5 py-2 text-left transition hover:bg-slate-50 dark:hover:bg-white/5"
    >
      <span className="truncate text-xs font-bold text-slate-900 dark:text-white">{title}</span>
      <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">{subtitle}</span>
    </button>
  );
}
