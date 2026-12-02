"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CircleAlert,
  CircleCheck,
  CircleX,
  Clock3,
  Download,
  Loader2,
  Lock,
  LockOpen,
  X,
  type LucideIcon,
} from "lucide-react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { directoryQuery, type DirectoryFilters, type DirectorySort, type DirectoryStatus } from "@/lib/company-verification-directory";
import { BULK_COMPANY_LIMIT, type BulkCompanyAction } from "@/lib/validation/admin-company-bulk";
import { cn } from "@/lib/utils";
import { STATUS_META, TRACK_LABEL } from "./status-meta";

export type VerificationRow = {
  id: string;
  name: string;
  legalName: string;
  email: string | null;
  track: string;
  location: string;
  documents: number;
  status: DirectoryStatus;
  locked: boolean;
  lockReason: string | null;
  riskScore: number | null;
  /** Submitted date, or created date when `submitted` is false. ISO string. */
  submittedAt: string;
  submitted: boolean;
  reviewer: string | null;
};

type BulkResult = { companyId: string; name: string; ok: boolean; message: string };

type ActionSpec = {
  label: string;
  icon: LucideIcon;
  danger?: boolean;
  /** Reason shown to every affected company; required. */
  reason?: { label: string; placeholder: string };
  /** Word the admin types to confirm. */
  typed?: string;
  /** Which selected rows the action applies to; others are left out and listed. */
  eligible: (row: VerificationRow) => boolean;
  ineligibleNote?: string;
  consequences: string[];
};

const ACTIONS: Record<BulkCompanyAction, ActionSpec> = {
  IN_REVIEW: {
    label: "Move to review",
    icon: Clock3,
    eligible: (r) => r.status !== "IN_REVIEW",
    ineligibleNote: "already in review",
    consequences: ["Status changes to In review.", "Companies are not emailed."],
  },
  ESCALATED: {
    label: "Escalate",
    icon: CircleAlert,
    eligible: (r) => r.status !== "ESCALATED",
    ineligibleNote: "already escalated",
    consequences: ["Status changes to Escalated for a senior check.", "Each company is told its review was escalated."],
  },
  APPROVED: {
    label: "Approve",
    icon: CircleCheck,
    eligible: (r) => r.status !== "APPROVED" && r.documents > 0,
    ineligibleNote: "already approved or has no documents",
    consequences: [
      "Only companies whose every document passed its check are approved; the server skips and lists the rest.",
      "Approved companies become verified and are emailed.",
    ],
  },
  REJECTED: {
    label: "Reject",
    icon: CircleX,
    danger: true,
    reason: { label: "What should they fix?", placeholder: "e.g. The trade licence is expired. Upload the renewed licence." },
    eligible: (r) => r.status !== "REJECTED",
    ineligibleNote: "already rejected",
    consequences: ["Each company is emailed this reason and asked to re-upload documents.", "Their products stay listed."],
  },
  LOCK: {
    label: "Lock sellers",
    icon: Lock,
    danger: true,
    typed: "LOCK",
    reason: { label: "Reason the seller will see", placeholder: "e.g. Listings break the marketplace rules on counterfeit goods." },
    eligible: (r) => !r.locked,
    ineligibleNote: "already locked",
    consequences: [
      "Their listings are hidden and posting and messaging are paused.",
      "Nothing is deleted: profile, documents, products, packages and payments are kept.",
      "Unlock restores everything. Each seller is emailed the reason.",
    ],
  },
  UNLOCK: {
    label: "Unlock",
    icon: LockOpen,
    eligible: (r) => r.locked,
    ineligibleNote: "not locked",
    consequences: ["Listings, posting and messaging are restored.", "Each seller is told the lock was lifted."],
  },
};

const SORTABLE: Array<{ label: string; sort?: DirectorySort; className?: string }> = [
  { label: "Company", sort: "name" },
  { label: "Track", sort: "track" },
  { label: "Location" },
  { label: "Docs", sort: "documents", className: "text-right" },
  { label: "Status", sort: "status" },
  { label: "Risk", sort: "risk", className: "text-right" },
  { label: "Submitted", sort: "submitted" },
  { label: "Reviewer" },
];

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Africa/Addis_Ababa" });

/** CSV cell, quoted, with spreadsheet-formula characters neutralised. */
const csvCell = (value: string | number | null) => {
  let text = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

export function VerificationTable({
  rows,
  filters,
  matching,
  page,
  totalPages,
}: {
  rows: VerificationRow[];
  filters: DirectoryFilters;
  matching: number;
  page: number;
  totalPages: number;
}) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  // Selected rows by id; kept while paging so a selection can span pages.
  const [selected, setSelected] = useState<Map<string, VerificationRow>>(new Map());
  const lastClicked = useRef<number | null>(null);

  const [action, setAction] = useState<BulkCompanyAction | null>(null);
  const [reason, setReason] = useState("");
  const [typed, setTyped] = useState("");
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<{ action: BulkCompanyAction; items: BulkResult[] } | null>(null);

  const selectedRows = useMemo(() => [...selected.values()], [selected]);
  const pageIds = rows.map((r) => r.id);
  const pageSelected = pageIds.filter((id) => selected.has(id)).length;
  const allOnPage = rows.length > 0 && pageSelected === rows.length;

  const setRows = (toAdd: VerificationRow[], on: boolean) =>
    setSelected((prev) => {
      const next = new Map(prev);
      for (const row of toAdd) {
        if (!on) next.delete(row.id);
        else if (!next.has(row.id)) {
          if (next.size >= BULK_COMPANY_LIMIT) {
            toast({ title: `Up to ${BULK_COMPANY_LIMIT} companies at a time`, description: "Finish this batch, then select the next." });
            break;
          }
          next.set(row.id, row);
        }
      }
      return next;
    });

  const onRowCheck = (index: number, shift: boolean) => {
    const row = rows[index];
    const on = !selected.has(row.id);
    if (shift && lastClicked.current !== null) {
      const [a, b] = [lastClicked.current, index].sort((x, y) => x - y);
      setRows(rows.slice(a, b + 1), on);
    } else {
      setRows([row], on);
    }
    lastClicked.current = index;
  };

  const spec = action ? ACTIONS[action] : null;
  const eligibleRows = spec ? selectedRows.filter(spec.eligible) : [];
  const skippedRows = spec ? selectedRows.filter((r) => !spec.eligible(r)) : [];
  const reasonOk = !spec?.reason || reason.trim().length >= 5;
  const typedOk = !spec?.typed || typed.trim().toUpperCase() === spec.typed;

  const openAction = (next: BulkCompanyAction) => {
    setAction(next);
    setReason("");
    setTyped("");
  };

  const run = async () => {
    if (!action || eligibleRows.length === 0) return;
    setRunning(true);
    try {
      const res = await fetch("/api/admin/companies/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, companyIds: eligibleRows.map((r) => r.id), reason: reason.trim() || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "The action could not be applied.");
      const items: BulkResult[] = data.results ?? [];
      setResults({ action, items });
      // Keep failures (and rows the action did not apply to) selected for a retry.
      const failedIds = new Set(items.filter((i) => !i.ok).map((i) => i.companyId));
      setSelected((prev) => new Map([...prev].filter(([id]) => failedIds.has(id) || skippedRows.some((r) => r.id === id))));
      setAction(null);
      startRefresh(() => router.refresh());
    } catch (error) {
      toast({
        title: "Bulk action failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setRunning(false);
    }
  };

  const exportCsv = () => {
    const list = selectedRows.length ? selectedRows : rows;
    const header = ["Company", "Legal name", "Email", "Track", "Location", "Documents", "Status", "Locked", "Risk score", "Submitted", "Reviewer"];
    const lines = list.map((r) =>
      [
        r.name,
        r.legalName,
        r.email,
        TRACK_LABEL[r.track] ?? r.track,
        r.location,
        r.documents,
        STATUS_META[r.status].label,
        r.locked ? "Yes" : "No",
        r.riskScore != null ? r.riskScore.toFixed(2) : "",
        r.submitted ? formatDate(r.submittedAt) : "",
        r.reviewer,
      ]
        .map(csvCell)
        .join(","),
    );
    const blob = new Blob([[header.map(csvCell).join(","), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `company-verifications-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const start = matching === 0 ? 0 : (page - 1) * filters.perPage + 1;
  const end = Math.min(page * filters.perPage, matching);

  return (
    <div className={cn("transition-opacity", refreshing && "opacity-60")}>
      {/* ── Table ── */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[960px] text-sm">
          <thead>
            <tr className="border-b border-slate-200/80 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <th scope="col" className="w-10 py-3 pl-4">
                <input
                  type="checkbox"
                  aria-label={allOnPage ? "Unselect this page" : "Select this page"}
                  checked={allOnPage}
                  ref={(el) => {
                    if (el) el.indeterminate = pageSelected > 0 && !allOnPage;
                  }}
                  onChange={() => setRows(rows, !allOnPage)}
                  className="h-4 w-4 rounded border-slate-300 accent-[#0b4627]"
                />
              </th>
              {SORTABLE.map((col) => {
                const active = col.sort === filters.sort;
                const nextDir = active && filters.dir === "desc" ? "asc" : active ? "desc" : col.sort === "name" ? "asc" : "desc";
                return (
                  <th key={col.label} scope="col" className={cn("px-3 py-3", col.className)} aria-sort={active ? (filters.dir === "asc" ? "ascending" : "descending") : undefined}>
                    {col.sort ? (
                      <Link
                        scroll={false}
                        href={`/dashboard/company-verifications${directoryQuery(filters, { sort: col.sort, dir: nextDir })}`}
                        className={cn("inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white", active && "text-slate-900 dark:text-white")}
                      >
                        {col.label}
                        {active ? (filters.dir === "asc" ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />) : <ArrowUpDown className="h-3.5 w-3.5 opacity-50" />}
                      </Link>
                    ) : (
                      col.label
                    )}
                  </th>
                );
              })}
              <th scope="col" className="py-3 pr-4 text-right">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/5">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-4 py-14 text-center text-sm text-slate-500">
                  No companies match these filters.
                </td>
              </tr>
            ) : (
              rows.map((row, index) => {
                const meta = STATUS_META[row.status];
                const isSelected = selected.has(row.id);
                return (
                  <tr key={row.id} className={cn("transition-colors", isSelected ? "bg-emerald-50/60 dark:bg-emerald-500/5" : "hover:bg-slate-50 dark:hover:bg-white/[0.02]")}>
                    <td className="py-3 pl-4">
                      <input
                        type="checkbox"
                        aria-label={`Select ${row.name}`}
                        checked={isSelected}
                        onChange={() => undefined}
                        onClick={(e) => onRowCheck(index, e.shiftKey)}
                        className="h-4 w-4 rounded border-slate-300 accent-[#0b4627]"
                      />
                    </td>
                    <td className="max-w-[260px] px-3 py-3">
                      <Link href={`/dashboard/company-verifications/${row.id}`} className="block truncate font-bold text-slate-900 hover:text-[#0b4627] hover:underline dark:text-white dark:hover:text-emerald-400">
                        {row.name}
                      </Link>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {row.legalName !== row.name ? row.legalName : row.email ?? "—"}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-slate-700 dark:text-slate-300">{TRACK_LABEL[row.track] ?? row.track}</td>
                    <td className="px-3 py-3 text-slate-600 dark:text-slate-400">{row.location || "—"}</td>
                    <td className="px-3 py-3 text-right tabular-nums text-slate-700 dark:text-slate-300">{row.documents}</td>
                    <td className="px-3 py-3">
                      <span className="flex flex-wrap items-center gap-1">
                        <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ring-inset", meta.badge)}>
                          <meta.icon className="h-3 w-3" aria-hidden="true" />
                          {meta.label}
                        </span>
                        {row.locked && (
                          <span title={row.lockReason ?? "Locked"} className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700 ring-1 ring-inset ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30">
                            <Lock className="h-3 w-3" aria-hidden="true" /> Locked
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-slate-700 dark:text-slate-300">
                      {row.riskScore != null ? row.riskScore.toFixed(2) : "—"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-700 dark:text-slate-300">
                      {formatDate(row.submittedAt)}
                      {!row.submitted && <span className="block text-[11px] text-slate-400">created</span>}
                    </td>
                    <td className="px-3 py-3 text-slate-600 dark:text-slate-400">{row.reviewer ?? "—"}</td>
                    <td className="py-3 pr-4 text-right">
                      <Button asChild size="sm" variant="outline" className="h-8">
                        <Link href={`/dashboard/company-verifications/${row.id}`}>Review</Link>
                      </Button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ── Paging ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span>
          Showing <strong className="text-slate-800 dark:text-slate-200">{start}–{end}</strong> of{" "}
          <strong className="text-slate-800 dark:text-slate-200">{matching.toLocaleString()}</strong>
          {selected.size > 0 && ` · ${selected.size} selected across pages`}
        </span>
        <span className="flex items-center gap-2">
          <span>
            Page {page} of {totalPages}
          </span>
          <PageLink disabled={page <= 1} href={`/dashboard/company-verifications${directoryQuery(filters, { page: page - 1 })}`}>
            Previous
          </PageLink>
          <PageLink disabled={page >= totalPages} href={`/dashboard/company-verifications${directoryQuery(filters, { page: page + 1 })}`}>
            Next
          </PageLink>
        </span>
      </div>

      {/* ── Bulk action bar ── */}
      {selected.size > 0 && (
        <div className="sticky bottom-3 z-20 mx-3 mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white/95 p-2.5 shadow-xl backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
          <span className="px-2 text-xs font-bold text-slate-900 dark:text-white">
            {selected.size} selected
          </span>
          <span className="h-5 w-px bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
          {(Object.keys(ACTIONS) as BulkCompanyAction[]).map((id) => {
            const a = ACTIONS[id];
            const count = selectedRows.filter(a.eligible).length;
            return (
              <button
                key={id}
                type="button"
                disabled={count === 0}
                onClick={() => openAction(id)}
                title={count === 0 ? `None of the selected companies qualify (${a.ineligibleNote})` : undefined}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-40",
                  a.danger
                    ? "text-rose-700 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-500/10"
                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10",
                )}
              >
                <a.icon className="h-3.5 w-3.5" aria-hidden="true" />
                {a.label}
                <span className="tabular-nums text-slate-400">{count}</span>
              </button>
            );
          })}
          <span className="ml-auto flex items-center gap-1">
            <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10">
              <Download className="h-3.5 w-3.5" aria-hidden="true" /> Export CSV
            </button>
            <button type="button" onClick={() => setSelected(new Map())} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10">
              <X className="h-3.5 w-3.5" aria-hidden="true" /> Clear
            </button>
          </span>
        </div>
      )}

      {/* ── Confirm ── */}
      <AlertDialog open={action !== null} onOpenChange={(open) => !open && !running && setAction(null)}>
        <AlertDialogContent className="max-w-lg">
          {spec && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                  <spec.icon className={cn("h-5 w-5", spec.danger ? "text-rose-600" : "text-[#0b4627]")} />
                  {spec.label} {eligibleRows.length} compan{eligibleRows.length === 1 ? "y" : "ies"}?
                </AlertDialogTitle>
                <AlertDialogDescription asChild>
                  <div className="space-y-3 text-sm">
                    <ul className="list-disc space-y-1 pl-5 text-slate-600 dark:text-slate-300">
                      {spec.consequences.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                    <div className="max-h-32 overflow-y-auto rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:bg-white/5 dark:text-slate-200">
                      {eligibleRows.map((r) => r.name).join(" · ")}
                    </div>
                    {skippedRows.length > 0 && (
                      <p className="text-xs text-amber-700 dark:text-amber-400">
                        {skippedRows.length} selected compan{skippedRows.length === 1 ? "y is" : "ies are"} left out ({spec.ineligibleNote}).
                      </p>
                    )}
                  </div>
                </AlertDialogDescription>
              </AlertDialogHeader>

              {spec.reason && (
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{spec.reason.label}</span>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    maxLength={500}
                    rows={3}
                    placeholder={spec.reason.placeholder}
                    className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm focus:border-[#0b4627] focus:outline-none focus:ring-2 focus:ring-[#0b4627]/20 dark:border-slate-700 dark:bg-slate-900"
                  />
                  <span className="text-[11px] text-slate-400">Every selected company sees this. At least 5 characters.</span>
                </label>
              )}

              {spec.typed && (
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Type <code className="rounded bg-slate-100 px-1 dark:bg-white/10">{spec.typed}</code> to confirm
                  </span>
                  <input
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    autoComplete="off"
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20 dark:border-slate-700 dark:bg-slate-900"
                  />
                </label>
              )}

              <AlertDialogFooter>
                <AlertDialogCancel disabled={running}>Cancel</AlertDialogCancel>
                <Button
                  type="button"
                  onClick={() => void run()}
                  disabled={running || eligibleRows.length === 0 || !reasonOk || !typedOk}
                  className={spec.danger ? "bg-rose-600 hover:bg-rose-700" : "bg-[#0b4627] hover:bg-[#08351d]"}
                >
                  {running && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                  {running ? "Working…" : `${spec.label} ${eligibleRows.length}`}
                </Button>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Results ── */}
      <AlertDialog open={results !== null} onOpenChange={(open) => !open && setResults(null)}>
        <AlertDialogContent className="max-w-lg">
          {results && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {ACTIONS[results.action].label}: {results.items.filter((i) => i.ok).length} done
                  {results.items.some((i) => !i.ok) ? `, ${results.items.filter((i) => !i.ok).length} not changed` : ""}
                </AlertDialogTitle>
                <AlertDialogDescription asChild>
                  <ul className="max-h-72 space-y-1.5 overflow-y-auto text-sm">
                    {results.items.map((item) => (
                      <li key={item.companyId} className="flex items-start gap-2">
                        {item.ok ? (
                          <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-label="Done" />
                        ) : (
                          <CircleX className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-label="Not changed" />
                        )}
                        <span>
                          <strong className="text-slate-900 dark:text-white">{item.name}</strong>
                          {!item.ok && <span className="block text-xs text-slate-500">{item.message}</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                </AlertDialogDescription>
              </AlertDialogHeader>
              {results.items.some((i) => !i.ok) && (
                <p className="text-xs text-slate-500">Companies that were not changed stay selected so you can review them.</p>
              )}
              <AlertDialogFooter>
                <AlertDialogCancel>Close</AlertDialogCancel>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function PageLink({ href, disabled, children }: { href: string; disabled: boolean; children: React.ReactNode }) {
  return disabled ? (
    <span className="inline-flex h-8 items-center rounded-lg border border-slate-200 px-3 text-slate-300 dark:border-slate-800 dark:text-slate-600">{children}</span>
  ) : (
    <Link href={href} scroll={false} className="inline-flex h-8 items-center rounded-lg border border-slate-200 px-3 font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-white/5">
      {children}
    </Link>
  );
}
