"use client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { api, ErrorMessage, label, Pager, selectClass, useApi, type Subscription } from "./shared";
import { SubscriptionTable } from "./components/SubscriptionTable";
import { ApprovalDialog } from "./components/ApprovalDialog";
import { RejectionDialog } from "./components/RejectionDialog";
import { CancellationDialog } from "./components/CancellationDialog";

type Action = "APPROVE" | "REJECT" | "CANCEL";

export function SubscriptionManager({ revision, refresh }: { revision: number; refresh: () => void }) {
  const [status, setStatus] = useState("PENDING");
  const [search, setSearch] = useState("");
  // Debounced copy of the search box so typing does not fire a request per keystroke.
  const [query, setQuery] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);
  const [page, setPage] = useState(1);
  const [review, setReview] = useState<{ subscription: Subscription; action: Action } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const result = useApi<{ subscriptions: Subscription[]; total: number }>(
    `/subscriptions?page=${page}&limit=25${status ? `&status=${status}` : ""}${query ? `&search=${encodeURIComponent(query)}` : ""}`,
    revision
  );

  const open = (subscription: Subscription, action: Action) => {
    setError(null);
    setReview({ subscription, action });
  };

  async function handleApprove(payload: {
    id: string;
    action: "APPROVE";
    paidAmount: number;
    paymentReference?: string;
    paidAt?: string;
    note?: string;
  }) {
    setBusy(true);
    setError(null);
    setNotice("");
    try {
      await api("/subscriptions", { method: "PATCH", body: JSON.stringify(payload) });
      setNotice("Subscription approved and access activated.");
      setReview(null);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to approve the subscription.");
    } finally {
      setBusy(false);
    }
  }

  async function handleReject(payload: { id: string; action: "REJECT"; note: string }) {
    setBusy(true);
    setError(null);
    setNotice("");
    try {
      await api("/subscriptions", { method: "PATCH", body: JSON.stringify(payload) });
      setNotice("Package request rejected.");
      setReview(null);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reject the subscription request.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCancel(payload: { id: string; action: "CANCEL"; note: string }) {
    setBusy(true);
    setError(null);
    setNotice("");
    try {
      await api("/subscriptions", { method: "PATCH", body: JSON.stringify(payload) });
      setNotice("Subscription cancelled and access removed.");
      setReview(null);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to cancel the subscription.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4" aria-label="Requests and subscriptions">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Requests & subscriptions</h2>
          <p className="text-sm text-muted-foreground">
            Review payment, approve access, and inspect subscription history.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm">
          Search subscriptions
          <Input value={search} placeholder="Customer, email or payment reference" onChange={event => { setSearch(event.target.value); setPage(1); }} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Subscription status
          <select
            aria-label="Subscription status"
            className={selectClass}
            value={status}
            disabled={busy}
            onChange={e => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            {["PENDING", "ACTIVE", "EXPIRED", "REJECTED", "CANCELLED", "REPLACED"].map(s => (
              <option key={s} value={s}>
                {label(s)}
              </option>
            ))}
          </select>
        </label>
        <Button variant="outline" disabled={busy} onClick={() => { setSearch(""); setQuery(""); setStatus(""); setPage(1); }}>Reset filters</Button>
        </div>
      </div>

      <ErrorMessage message={result.error || (!review ? error : null)} />
      {notice && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">{notice}</p>}

      {result.loading ? (
        <p role="status" className="py-10 text-center text-muted-foreground">
          Loading subscriptions…
        </p>
      ) : (
        result.data && (
          <>
            <SubscriptionTable
              subscriptions={result.data.subscriptions}
              // Cached rows may be stale while refreshing; block actions until fresh.
              busy={busy || result.refreshing}
              onApprove={s => open(s, "APPROVE")}
              onReject={s => open(s, "REJECT")}
              onCancel={s => open(s, "CANCEL")}
            />
            <Pager page={page} total={result.data.total} busy={busy} onChange={setPage} />
          </>
        )
      )}

      {review?.action === "APPROVE" && (
        <ApprovalDialog
          subscription={review.subscription}
          busy={busy}
          error={error}
          onConfirm={handleApprove}
          onClose={() => setReview(null)}
        />
      )}

      {review?.action === "REJECT" && (
        <RejectionDialog
          subscription={review.subscription}
          busy={busy}
          error={error}
          onConfirm={handleReject}
          onClose={() => setReview(null)}
        />
      )}

      {review?.action === "CANCEL" && (
        <CancellationDialog
          subscription={review.subscription}
          busy={busy}
          error={error}
          onConfirm={handleCancel}
          onClose={() => setReview(null)}
        />
      )}
    </section>
  );
}
