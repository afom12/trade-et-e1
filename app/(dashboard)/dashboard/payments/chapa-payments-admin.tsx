"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Search,
  Undo2,
  WalletCards,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "@/hooks/use-toast";

type Filter = "NEEDS_REVIEW" | "UNCLAIMED" | "SUCCEEDED" | "REFUNDED" | "PENDING" | "CLOSED" | "ALL";

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: "NEEDS_REVIEW", label: "Needs review" },
  { id: "UNCLAIMED", label: "Unclaimed onboarding" },
  { id: "PENDING", label: "In progress" },
  { id: "SUCCEEDED", label: "Paid" },
  { id: "REFUNDED", label: "Refunded" },
  { id: "CLOSED", label: "Failed / expired" },
  { id: "ALL", label: "All" },
];

interface Payment {
  id: string;
  transactionReference: string;
  providerReference: string | null;
  status: string;
  purpose: string;
  amount: string;
  currency: string;
  providerMode: string | null;
  providerFee: string | null;
  failureReason: string | null;
  createdAt: string;
  paidAt: string | null;
  claimedAt: string | null;
  refundedAt: string | null;
  refundAmount: string | null;
  refundReference: string | null;
  resolvedAt: string | null;
  resolutionNote: string | null;
  customer: { name: string; email: string };
  company: string | null;
  packages: string[];
}

interface Ledger {
  total: number;
  page: number;
  limit: number;
  counts: Partial<Record<Filter, number>>;
  payments: Payment[];
}

type Dialog =
  | { kind: "refund"; payment: Payment }
  | { kind: "resolve"; payment: Payment }
  | null;

const STATUS_TONE: Record<string, string> = {
  SUCCEEDED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  NEEDS_REVIEW: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  REFUNDED: "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300",
  PENDING: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300",
  CREATED: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300",
};

const money = (amount: string | null, currency: string) =>
  amount === null ? "—" : `${Number(amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—";

/**
 * Operator view of the Chapa ledger: payments held for review, paid onboarding
 * that never became a workspace, refunds, and everything else. Actions call
 * /api/admin/payments/chapa/{txRef}.
 */
export function ChapaPaymentsAdmin() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const requested = params.get("status") as Filter | null;
  const filter: Filter = FILTERS.some(f => f.id === requested) ? requested! : "NEEDS_REVIEW";

  const [ledger, setLedger] = useState<Ledger | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [busyRef, setBusyRef] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ status: filter, page: String(page), limit: "25" });
      if (search) qs.set("q", search);
      const res = await fetch(`/api/admin/payments/chapa?${qs}`, { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Payments could not be loaded.");
      setLedger(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payments could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [filter, page, search]);

  useEffect(() => {
    void load();
  }, [load]);

  const selectFilter = (next: Filter) => {
    setPage(1);
    router.replace(`${pathname}?status=${next}`, { scroll: false });
  };

  const act = async (payment: Payment, body: Record<string, unknown>, success: string) => {
    setBusyRef(payment.transactionReference);
    try {
      const res = await fetch(`/api/admin/payments/chapa/${encodeURIComponent(payment.transactionReference)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "The action could not be completed.");
      toast({ title: success, description: `Status: ${data.status}` });
      setDialog(null);
      await load();
    } catch (err) {
      toast({ title: "Action failed", description: err instanceof Error ? err.message : "Please try again.", variant: "destructive" });
    } finally {
      setBusyRef(null);
    }
  };

  const pages = ledger ? Math.max(1, Math.ceil(ledger.total / ledger.limit)) : 1;

  return (
    <div className="w-full min-w-0 space-y-5 pb-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            <WalletCards className="h-7 w-7 text-primary" /> Payments
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Chapa payments that need a person: review holds, unclaimed onboarding payments, and refunds.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading} className="gap-1.5">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      <nav aria-label="Payment filters" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {FILTERS.map(f => {
          const count = ledger?.counts[f.id];
          const active = f.id === filter;
          return (
            <button
              key={f.id}
              type="button"
              aria-pressed={active}
              onClick={() => selectFilter(f.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              {f.label}
              {count ? (
                <span className={`rounded-full px-1.5 text-[10px] ${active ? "bg-white/20" : "bg-rose-500 text-white"}`}>{count}</span>
              ) : null}
            </button>
          );
        })}
      </nav>

      <form
        onSubmit={e => { e.preventDefault(); setPage(1); setSearch(query.trim()); }}
        className="flex max-w-md gap-2"
      >
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden />
          <Input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Reference, email or company"
            className="pl-8"
            aria-label="Search payments"
          />
        </div>
        <Button type="submit" variant="secondary">Search</Button>
      </form>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {error}
          <Button size="sm" variant="outline" onClick={() => void load()}>Retry</Button>
        </div>
      )}

      {loading && !ledger ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : ledger && ledger.payments.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed p-12 text-center">
          <CheckCircle2 className="h-8 w-8 text-emerald-500" aria-hidden />
          <p className="text-sm font-medium">Nothing here</p>
          <p className="text-xs text-muted-foreground">No payments match this view.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {ledger?.payments.map(payment => (
            <PaymentRow
              key={payment.id}
              payment={payment}
              busy={busyRef === payment.transactionReference}
              onReverify={() => void act(payment, { action: "reverify" }, "Payment re-verified")}
              onRefund={() => setDialog({ kind: "refund", payment })}
              onResolve={() => setDialog({ kind: "resolve", payment })}
            />
          ))}
        </ul>
      )}

      {ledger && pages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Page {page} of {pages} · {ledger.total} payments</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1 || loading} onClick={() => setPage(p => p - 1)}>Previous</Button>
            <Button size="sm" variant="outline" disabled={page >= pages || loading} onClick={() => setPage(p => p + 1)}>Next</Button>
          </div>
        </div>
      )}

      <ActionDialog
        // Remount per payment so the form starts empty each time.
        key={dialog ? `${dialog.kind}:${dialog.payment.id}` : "closed"}
        dialog={dialog}
        busy={dialog !== null && busyRef === dialog.payment.transactionReference}
        onClose={() => setDialog(null)}
        onSubmit={(body, success) => dialog && void act(dialog.payment, body, success)}
      />
    </div>
  );
}

function PaymentRow({
  payment,
  busy,
  onReverify,
  onRefund,
  onResolve,
}: {
  payment: Payment;
  busy: boolean;
  onReverify: () => void;
  onRefund: () => void;
  onResolve: () => void;
}) {
  const paid = payment.status === "SUCCEEDED" || (payment.status === "NEEDS_REVIEW" && payment.paidAt);
  const unclaimed = payment.purpose === "SELLER_ONBOARDING" && payment.status === "SUCCEEDED" && !payment.claimedAt;
  const canReverify = ["NEEDS_REVIEW", "CREATED", "PENDING", "FAILED", "CANCELLED", "EXPIRED"].includes(payment.status)
    && !payment.resolvedAt;
  const canResolve = (payment.status === "NEEDS_REVIEW" || unclaimed) && !payment.resolvedAt;

  return (
    <li className="rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_TONE[payment.status] ?? "bg-muted text-muted-foreground"}`}>
              {payment.status.replace("_", " ")}
            </span>
            {unclaimed && (
              <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-semibold text-orange-800 dark:bg-orange-500/15 dark:text-orange-300">
                Workspace not created
              </span>
            )}
            {payment.providerMode === "test" && (
              <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-white/10 dark:text-slate-300">TEST MODE</span>
            )}
            {payment.resolvedAt && (
              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">Resolved</span>
            )}
          </div>
          <p className="text-base font-bold tabular-nums">{money(payment.amount, payment.currency)}</p>
          <p className="truncate text-sm text-foreground">
            {payment.packages.join(", ") || "Package"} · {payment.company ?? "No workspace yet"}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {payment.customer.name} · {payment.customer.email}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canReverify && (
            <Button size="sm" variant="outline" disabled={busy} onClick={onReverify} className="gap-1.5">
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              {payment.status === "NEEDS_REVIEW" ? "Retry activation" : "Re-verify"}
            </Button>
          )}
          {paid && !payment.refundedAt && (
            <Button size="sm" variant="outline" disabled={busy} onClick={onRefund} className="gap-1.5">
              <Undo2 className="h-3.5 w-3.5" /> Refund
            </Button>
          )}
          {canResolve && (
            <Button size="sm" disabled={busy} onClick={onResolve} className="gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5" /> Mark resolved
            </Button>
          )}
        </div>
      </div>

      {payment.failureReason && (
        <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> {payment.failureReason}
        </p>
      )}
      {payment.resolutionNote && (
        <p className="mt-2 text-xs text-muted-foreground">Resolution: {payment.resolutionNote}</p>
      )}

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 border-t pt-3 text-xs sm:grid-cols-4">
        <Detail label="Reference" value={payment.transactionReference} mono />
        <Detail label="Chapa ref" value={payment.providerReference ?? "—"} mono />
        <Detail label="Created" value={when(payment.createdAt)} />
        <Detail label="Paid" value={when(payment.paidAt)} />
        <Detail label="Chapa fee" value={money(payment.providerFee, payment.currency)} />
        <Detail label="Type" value={payment.purpose === "SELLER_ONBOARDING" ? "Seller onboarding" : "Dashboard purchase"} />
        {payment.refundedAt && <Detail label="Refunded" value={`${money(payment.refundAmount, payment.currency)} · ${when(payment.refundedAt)}`} />}
        {payment.refundReference && <Detail label="Refund ref" value={payment.refundReference} mono />}
      </dl>
    </li>
  );
}

function Detail({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={`truncate text-foreground ${mono ? "font-mono" : ""}`} title={value}>{value}</dd>
    </div>
  );
}

function ActionDialog({
  dialog,
  busy,
  onClose,
  onSubmit,
}: {
  dialog: Dialog;
  busy: boolean;
  onClose: () => void;
  onSubmit: (body: Record<string, unknown>, success: string) => void;
}) {
  const [text, setText] = useState("");
  const [amount, setAmount] = useState("");
  const [revokeAccess, setRevokeAccess] = useState(true);

  if (!dialog) return null;
  const { payment } = dialog;
  const partial = amount.trim() !== "" && Number(amount) < Number(payment.amount);

  return (
    <AlertDialog open onOpenChange={open => !open && !busy && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{dialog.kind === "refund" ? "Refund through Chapa" : "Mark as resolved"}</AlertDialogTitle>
          <AlertDialogDescription>
            {dialog.kind === "refund"
              ? `Sends a refund for ${money(payment.amount, payment.currency)} (${payment.transactionReference}). Chapa's fee is not returned to you.`
              : "Record what was done (for example, access granted manually or refunded in the Chapa dashboard). This removes it from the review queue."}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-3">
          {dialog.kind === "refund" && (
            <div className="space-y-1.5">
              <label htmlFor="refund-amount" className="text-sm font-medium">Amount ({payment.currency})</label>
              <Input
                id="refund-amount"
                inputMode="decimal"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder={`Leave empty for the full ${Number(payment.amount).toLocaleString("en-US")}`}
              />
            </div>
          )}
          <div className="space-y-1.5">
            <label htmlFor="action-note" className="text-sm font-medium">{dialog.kind === "refund" ? "Reason" : "Note"}</label>
            <textarea
              id="action-note"
              value={text}
              onChange={e => setText(e.target.value)}
              rows={3}
              maxLength={dialog.kind === "refund" ? 250 : 500}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          {dialog.kind === "refund" && (
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={partial ? revokeAccess : true}
                disabled={!partial}
                onChange={e => setRevokeAccess(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                Cancel the package this payment activated
                <span className="block text-xs text-muted-foreground">
                  {partial ? "Optional for a partial refund." : "Always done for a full refund."}
                </span>
              </span>
            </label>
          )}
        </div>

        <AlertDialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button
            disabled={busy || text.trim().length < 3}
            variant={dialog.kind === "refund" ? "destructive" : "default"}
            onClick={() =>
              dialog.kind === "refund"
                ? onSubmit(
                    { action: "refund", reason: text.trim(), revokeAccess: partial ? revokeAccess : true, ...(amount.trim() ? { amount: amount.trim() } : {}) },
                    "Refund sent to Chapa",
                  )
                : onSubmit({ action: "resolve", note: text.trim() }, "Payment marked resolved")
            }
            className="gap-1.5"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {dialog.kind === "refund" ? "Send refund" : "Mark resolved"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
