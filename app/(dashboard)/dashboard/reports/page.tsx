"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, Flag, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";

interface ReportItem {
  id: string;
  reasonLabel: string;
  details: string | null;
  status: "OPEN" | "ACTION_TAKEN" | "DISMISSED";
  resolutionNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
  reporter: { id: string; name: string; email: string } | null;
  listing: { source: "catalog" | "seller"; id: string; title: string; href: string; status: string } | null;
}

const FILTERS = [
  { value: "OPEN", label: "Open" },
  { value: "ACTION_TAKEN", label: "Action taken" },
  { value: "DISMISSED", label: "Dismissed" },
  { value: "ALL", label: "All" },
] as const;

const STATUS_LABEL: Record<ReportItem["status"], string> = {
  OPEN: "Open",
  ACTION_TAKEN: "Action taken",
  DISMISSED: "Dismissed",
};

/**
 * Admin queue for buyer reports on Africa Trade listings (audit P0).
 * Closing a report records the decision; acting on the listing itself
 * (reject, archive, lock the supplier) uses the existing Products and
 * Suppliers tools, linked from each row.
 */
export default function ListingReportsPage() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["value"]>("OPEN");
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/listing-reports?status=${filter}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Reports could not be loaded.");
      setReports(data.reports ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reports could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

  async function decide(report: ReportItem, status: "ACTION_TAKEN" | "DISMISSED") {
    setBusyId(report.id);
    try {
      const res = await fetch("/api/admin/listing-reports", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: report.id, status, resolutionNote: notes[report.id] ?? "" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast({ title: "Not saved", description: data.error || "The decision could not be saved.", variant: "destructive" });
      } else {
        toast({ title: status === "ACTION_TAKEN" ? "Marked as action taken" : "Report dismissed" });
      }
      await load();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white">
            <Flag className="h-5 w-5 text-[#0b4627] dark:text-emerald-400" aria-hidden="true" /> Listing reports
          </h1>
          <p className="text-sm text-muted-foreground">Buyer reports on Africa Trade listings. Review the listing, act on it in Products or Suppliers, then close the report.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading} className="gap-1.5">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" /> Refresh
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter reports by status">
        {FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={filter === item.value}
            onClick={() => setFilter(item.value)}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              filter === item.value
                ? "bg-[#0b4627] text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error ? (
        <Card className="border-red-200 dark:border-red-900">
          <CardContent className="p-4 text-sm text-red-700 dark:text-red-400" role="alert">{error}</CardContent>
        </Card>
      ) : loading ? (
        <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading reports…
        </div>
      ) : reports.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            {filter === "OPEN" ? "No open reports. Nothing needs review." : "No reports in this view."}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <Card key={report.id} className="rounded-2xl">
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="text-base">{report.reasonLabel}</CardTitle>
                    <CardDescription>
                      {new Date(report.createdAt).toLocaleString()} · reported by{" "}
                      {report.reporter ? `${report.reporter.name} (${report.reporter.email})` : "a deleted account"}
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="shrink-0 font-semibold">{STATUS_LABEL[report.status]}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {report.listing ? (
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-semibold">{report.listing.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {report.listing.source === "catalog" ? "Admin catalogue" : "Supplier post"} · listing status {report.listing.status}
                    </span>
                    <Link href={report.listing.href} target="_blank" className="inline-flex items-center gap-1 text-xs font-semibold text-[#0b4627] underline dark:text-emerald-400">
                      Open listing <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </Link>
                    <Link href="/dashboard/products" className="text-xs font-semibold text-[#0b4627] underline dark:text-emerald-400">
                      Moderate in Products
                    </Link>
                  </p>
                ) : null}
                {report.details ? <p className="whitespace-pre-line rounded-lg bg-slate-50 p-3 dark:bg-slate-900">{report.details}</p> : null}
                {report.status === "OPEN" ? (
                  <div className="space-y-2">
                    <label htmlFor={`note-${report.id}`} className="block text-xs font-semibold text-muted-foreground">
                      Resolution note (optional, kept for the record)
                    </label>
                    <textarea
                      id={`note-${report.id}`}
                      rows={2}
                      maxLength={1000}
                      value={notes[report.id] ?? ""}
                      onChange={(event) => setNotes((prev) => ({ ...prev, [report.id]: event.target.value }))}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm dark:border-slate-800 dark:bg-slate-950"
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" disabled={busyId === report.id} onClick={() => void decide(report, "ACTION_TAKEN")}>
                        {busyId === report.id ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : null}
                        Action taken
                      </Button>
                      <Button size="sm" variant="outline" disabled={busyId === report.id} onClick={() => void decide(report, "DISMISSED")}>
                        Dismiss
                      </Button>
                    </div>
                  </div>
                ) : report.resolutionNote ? (
                  <p className="text-xs text-muted-foreground">Note: {report.resolutionNote}</p>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
