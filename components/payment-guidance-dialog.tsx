"use client";

import { useId, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  ExternalLink,
  Landmark,
  Loader2,
  Phone,
  RefreshCw,
  ShieldAlert,
  WifiOff,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { BankAccountList, CopyValue, formatMoney } from "@/components/bank-transfer-details";
import type { Proforma } from "@/lib/payments/bank-transfer/proforma";

/** Mirrors lib/payments/chapa CHAPA_MAX_AMOUNT_ETB; the server response carries the live value. */
const CHAPA_LIMIT_ETB = 10_000_000;
const SALES_DESK_PHONE = "9665";

export type PaymentErrorType =
  | "CHAPA_LIMIT_EXCEEDED"
  | "PERMISSION_REQUIRED"
  | "PROVIDER_UNAVAILABLE"
  | "DUPLICATE_OR_PENDING"
  | "GENERIC_ERROR";

/** What a failed payment API call told us. `code`/amounts come from structured responses. */
export type PaymentErrorDetails = {
  message: string;
  code?: string;
  amountEtb?: number;
  limitEtb?: number;
};

/** Builds error details from a payment endpoint's JSON body. */
export function paymentErrorFromResponse(data: unknown, fallback: string): PaymentErrorDetails {
  const body = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
  return {
    message: typeof body.error === "string" && body.error ? body.error : fallback,
    code: typeof body.code === "string" ? body.code : undefined,
    amountEtb: typeof body.amountEtb === "number" ? body.amountEtb : undefined,
    limitEtb: typeof body.limitEtb === "number" ? body.limitEtb : undefined,
  };
}

export const NETWORK_PAYMENT_ERROR: PaymentErrorDetails = {
  message: "The payment server took too long to respond. Please check your connection and try again.",
};

type Classified = {
  type: PaymentErrorType;
  title: string;
  description: string;
  amountEtb?: number;
  limitEtb: number;
};

export function classifyPaymentError(error?: PaymentErrorDetails | string | null): Classified {
  const details = typeof error === "string" ? { message: error } : error ?? { message: "" };
  const msg = details.message.trim();
  const limitEtb = details.limitEtb ?? CHAPA_LIMIT_ETB;

  if (details.code === "CHAPA_LIMIT_EXCEEDED" || /exceeds the Chapa transaction limit/i.test(msg)) {
    const parsed = msg.match(/costs\s+([0-9,]+(?:\.[0-9]+)?)\s*ETB/i)?.[1];
    return {
      type: "CHAPA_LIMIT_EXCEEDED",
      title: "This purchase is above the mobile-money limit",
      description:
        "Chapa, Telebirr and other local gateways accept up to 10 million ETB per transaction. Choose another way to complete this purchase.",
      amountEtb: details.amountEtb ?? (parsed ? Number(parsed.replace(/,/g, "")) : undefined),
      limitEtb,
    };
  }
  if (/owner or admin/i.test(msg)) {
    return {
      type: "PERMISSION_REQUIRED",
      title: "A company owner or admin must pay",
      description: "Package purchases and billing changes must be made by a company owner or workspace admin. Ask one of them to complete this payment.",
      limitEtb,
    };
  }
  if (/already pending/i.test(msg) || /overlapping/i.test(msg)) {
    return {
      type: "DUPLICATE_OR_PENDING",
      title: "You already have a request in progress",
      description: "A package request covering this marketplace is waiting for payment or approval. Finish or cancel that request first.",
      limitEtb,
    };
  }
  if (/connection|timeout|unavailable|taking too long|took too long/i.test(msg)) {
    return {
      type: "PROVIDER_UNAVAILABLE",
      title: "We couldn't reach the payment provider",
      description: "Nothing was charged. Check your connection and try again, or choose another payment method.",
      limitEtb,
    };
  }
  return {
    type: "GENERIC_ERROR",
    title: "Payment couldn't be started",
    description: msg || "Please review your selection and try again.",
    limitEtb,
  };
}

export type PaymentGuidanceProps = {
  isOpen: boolean;
  onClose: () => void;
  error?: PaymentErrorDetails | null;
  packageName?: string;
  /** Offered only when card checkout can actually take this package. */
  onSwitchToStripe?: () => void;
  onSwitchToChapa?: () => void;
  onRetry?: () => void;
  /** Enables the proforma-invoice bank-transfer route. Needs an existing company. */
  bankTransfer?: { companyId: string; packageId: string };
  /** Called after a proforma is issued so the caller can refresh pending packages. */
  onBankTransferRequested?: (proforma: Proforma) => void;
};

type Step = "options" | "bank-confirm" | "bank-done";

const TONES: Record<PaymentErrorType, { Icon: LucideIcon; tile: string }> = {
  CHAPA_LIMIT_EXCEEDED: { Icon: AlertTriangle, tile: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" },
  PERMISSION_REQUIRED: { Icon: ShieldAlert, tile: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300" },
  DUPLICATE_OR_PENDING: { Icon: RefreshCw, tile: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300" },
  PROVIDER_UNAVAILABLE: { Icon: WifiOff, tile: "bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200" },
  GENERIC_ERROR: { Icon: AlertTriangle, tile: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300" },
};

const etb = (amount: number) => `${Math.round(amount).toLocaleString("en-US")} ETB`;

/**
 * Payment recovery panel: explains why checkout stopped and offers the routes
 * that can actually complete it (card, bank transfer with proforma, sales desk).
 */
export function PaymentGuidanceCard({
  error,
  packageName,
  onSwitchToStripe,
  onSwitchToChapa,
  onRetry,
  onClose,
  bankTransfer,
  onBankTransferRequested,
  className = "",
  inDialog = false,
}: Omit<PaymentGuidanceProps, "isOpen" | "onClose"> & { onClose?: () => void; className?: string; inDialog?: boolean }) {
  const info = classifyPaymentError(error);
  const tone = TONES[info.type];
  const [step, setStep] = useState<Step>("options");
  const [purchaseOrder, setPurchaseOrder] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [bankError, setBankError] = useState<string | null>(null);
  const [result, setResult] = useState<{ proforma: Proforma; invoiceUrl: string } | null>(null);
  const [requestKey] = useState(() => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : undefined));
  const poId = useId();
  const isLimit = info.type === "CHAPA_LIMIT_EXCEEDED";

  async function requestProforma() {
    if (!bankTransfer) return;
    setSubmitting(true);
    setBankError(null);
    try {
      const res = await fetch("/api/payments/bank-transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...bankTransfer,
          requestKey,
          purchaseOrder: purchaseOrder.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.proforma) {
        setBankError(data?.error || "The proforma invoice could not be prepared. Please try again.");
        return;
      }
      setResult({ proforma: data.proforma, invoiceUrl: data.invoiceUrl });
      setStep("bank-done");
      onBankTransferRequested?.(data.proforma);
    } catch {
      setBankError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (step === "bank-done" && result) {
    const { proforma } = result;
    const wire = proforma.etbEquivalent ? formatMoney(proforma.etbEquivalent.amount, "ETB") : formatMoney(proforma.total.amount, proforma.total.currency);
    return (
      <Shell className={className} onClose={onClose} inDialog={inDialog}>
        <div className="flex items-start gap-3.5 pr-8">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            <CheckCircle2 className="h-6 w-6" aria-hidden />
          </span>
          <div className="min-w-0">
            <h3 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">Proforma invoice issued</h3>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
              We emailed you a copy. Your package activates once the transfer is confirmed, usually within one business day.
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 text-sm dark:border-white/10 dark:bg-white/10">
          <div className="bg-white p-3.5 dark:bg-slate-900">
            <dt className="text-xs text-slate-500 dark:text-slate-400">Amount to wire</dt>
            <dd className="mt-0.5 font-bold tabular-nums text-slate-900 dark:text-white">{wire}</dd>
          </div>
          <div className="bg-white p-3.5 dark:bg-slate-900">
            <dt className="text-xs text-slate-500 dark:text-slate-400">Payment reason</dt>
            <dd className="mt-0.5"><CopyValue value={proforma.payment.reference} label="payment reference" /></dd>
          </div>
        </dl>

        <BankAccountList payment={proforma.payment} />

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={onClose} className="h-10 rounded-lg">
            Done
          </Button>
          <Button asChild className="h-10 gap-2 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800">
            <a href={result.invoiceUrl} target="_blank" rel="noopener noreferrer">
              Open printable invoice <ExternalLink className="h-4 w-4" aria-hidden />
            </a>
          </Button>
        </div>
      </Shell>
    );
  }

  if (step === "bank-confirm") {
    return (
      <Shell className={className} onClose={onClose} inDialog={inDialog}>
        <button
          type="button"
          onClick={() => { setStep("options"); setBankError(null); }}
          className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden /> All payment options
        </button>
        <div>
          <h3 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">Pay by bank transfer</h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            We&apos;ll issue a proforma invoice for <strong className="text-slate-900 dark:text-white">{packageName ?? "this package"}</strong> with
            our official receiving accounts, and reserve it for your company.
          </p>
        </div>

        <ol className="space-y-2.5 rounded-xl bg-slate-50 p-4 text-sm dark:bg-white/[0.04]">
          {[
            "Get your proforma invoice now, by screen and email",
            "Wire the amount, quoting the invoice number",
            "We confirm the funds and activate your package",
          ].map((text, index) => (
            <li key={text} className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-[11px] font-bold text-white">{index + 1}</span>
              <span className="text-slate-700 dark:text-slate-200">{text}</span>
            </li>
          ))}
        </ol>

        <div className="space-y-1.5">
          <label htmlFor={poId} className="text-sm font-medium text-slate-800 dark:text-slate-200">
            Purchase order number <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <input
            id={poId}
            value={purchaseOrder}
            onChange={e => setPurchaseOrder(e.target.value.slice(0, 64))}
            placeholder="e.g. PO-2026-0142"
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 dark:border-white/15 dark:bg-white/5 dark:text-white"
          />
          <p className="text-xs text-slate-500 dark:text-slate-400">Printed on the invoice if your finance team needs it.</p>
        </div>

        {bankError && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
            {bankError}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={() => setStep("options")} disabled={submitting} className="h-10 rounded-lg">
            Back
          </Button>
          <Button
            type="button"
            onClick={() => void requestProforma()}
            disabled={submitting}
            className="h-10 gap-2 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Landmark className="h-4 w-4" aria-hidden />}
            {submitting ? "Preparing invoice…" : "Get proforma invoice"}
          </Button>
        </div>
      </Shell>
    );
  }

  return (
    <Shell className={className} onClose={onClose} inDialog={inDialog}>
      <div className="flex items-start gap-3.5 pr-8">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone.tile}`}>
          <tone.Icon className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0">
          {packageName && (
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {packageName}
            </p>
          )}
          <h3 className="text-lg font-bold leading-snug tracking-tight text-slate-900 dark:text-white">{info.title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{info.description}</p>
        </div>
      </div>

      {isLimit && info.amountEtb !== undefined && <LimitMeter amountEtb={info.amountEtb} limitEtb={info.limitEtb} />}

      {isLimit ? (
        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Ways to pay</p>
          {onSwitchToStripe && (
            <OptionRow
              Icon={CreditCard}
              iconTone="bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
              title="Pay by card"
              badge="Instant activation"
              text="Visa, Mastercard or Amex through Stripe, with no amount cap."
              onClick={onSwitchToStripe}
            />
          )}
          {bankTransfer ? (
            <OptionRow
              Icon={Landmark}
              iconTone="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
              title="Bank transfer with proforma invoice"
              badge="Best for ETB wires"
              text="Get an invoice with our official accounts. Activates once funds clear."
              onClick={() => setStep("bank-confirm")}
            />
          ) : null}
          <OptionRow
            Icon={Phone}
            iconTone="bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200"
            title="Talk to our sales desk"
            text={`Call ${SALES_DESK_PHONE} for split payments, credit terms or a stamped invoice.`}
            href={`tel:${SALES_DESK_PHONE}`}
          />
        </div>
      ) : null}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onClose && (
          <Button type="button" variant="ghost" onClick={onClose} className="h-10 rounded-lg text-slate-600 dark:text-slate-300">
            {isLimit ? "Not now" : "Close"}
          </Button>
        )}
        {!isLimit && onSwitchToChapa && (
          <Button type="button" variant="outline" onClick={onSwitchToChapa} className="h-10 rounded-lg">
            Pay with Chapa instead
          </Button>
        )}
        {!isLimit && onSwitchToStripe && info.type === "PROVIDER_UNAVAILABLE" && (
          <Button type="button" variant="outline" onClick={onSwitchToStripe} className="h-10 gap-2 rounded-lg">
            <CreditCard className="h-4 w-4" aria-hidden /> Pay by card instead
          </Button>
        )}
        {!isLimit && onRetry && info.type !== "PERMISSION_REQUIRED" && (
          <Button type="button" onClick={onRetry} className="h-10 gap-2 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800">
            <RefreshCw className="h-4 w-4" aria-hidden /> Try again
          </Button>
        )}
      </div>
    </Shell>
  );
}

function Shell({
  children,
  onClose,
  className,
  inDialog,
}: {
  children: React.ReactNode;
  onClose?: () => void;
  className?: string;
  inDialog: boolean;
}) {
  return (
    <div
      // The dialog already announces itself; inline use needs the alert role.
      role={inDialog ? undefined : "alert"}
      className={`relative space-y-5 rounded-2xl border border-slate-200 bg-white p-5 text-left dark:border-white/10 dark:bg-slate-900 sm:p-6 ${inDialog ? "" : "shadow-sm"} ${className}`}
    >
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:hover:bg-white/10 dark:hover:text-slate-200"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      )}
      {children}
    </div>
  );
}

/** Amount against the cap, so "how far over" reads at a glance. */
function LimitMeter({ amountEtb, limitEtb }: { amountEtb: number; limitEtb: number }) {
  const ratio = amountEtb / limitEtb;
  const share = Math.max(2, Math.min(100, (limitEtb / amountEtb) * 100));
  return (
    <div className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Your total</p>
          <p className="text-xl font-bold tabular-nums tracking-tight text-slate-900 dark:text-white">{etb(amountEtb)}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-500 dark:text-slate-400">Chapa limit per payment</p>
          <p className="text-sm font-semibold tabular-nums text-slate-700 dark:text-slate-200">{etb(limitEtb)}</p>
        </div>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-amber-200/70 dark:bg-amber-500/25" aria-hidden>
        <div className="h-full rounded-full bg-emerald-600" style={{ width: `${share}%` }} />
      </div>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
        {ratio >= 2
          ? `About ${Math.round(ratio).toLocaleString("en-US")}× the limit. Green shows what one Chapa payment covers.`
          : "Slightly over the limit. Green shows what one Chapa payment covers."}
      </p>
    </div>
  );
}

function OptionRow({
  Icon,
  iconTone,
  title,
  badge,
  text,
  onClick,
  href,
}: {
  Icon: LucideIcon;
  iconTone: string;
  title: string;
  badge?: string;
  text: string;
  onClick?: () => void;
  href?: string;
}) {
  const body = (
    <>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${iconTone}`}>
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-sm font-semibold text-slate-900 dark:text-white">{title}</span>
          {badge && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">
              {badge}
            </span>
          )}
        </span>
        <span className="mt-0.5 block text-xs leading-relaxed text-slate-500 dark:text-slate-400">{text}</span>
      </span>
      {href ? (
        <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-700" aria-hidden />
      ) : (
        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-700" aria-hidden />
      )}
    </>
  );
  const classes =
    "group flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-left transition-colors hover:border-emerald-600/50 hover:bg-emerald-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-white/10 dark:bg-white/[0.02] dark:hover:border-emerald-500/40 dark:hover:bg-emerald-500/5";
  return href ? (
    <a href={href} className={classes}>{body}</a>
  ) : (
    <button type="button" onClick={onClick} className={classes}>{body}</button>
  );
}

/** Modal wrapper around PaymentGuidanceCard. The card unmounts on close, so each open starts fresh. */
export function PaymentGuidanceDialog(props: PaymentGuidanceProps) {
  return (
    <AlertDialog open={props.isOpen} onOpenChange={open => !open && props.onClose()}>
      <AlertDialogContent className="max-w-lg gap-0 border-0 bg-transparent p-0 shadow-2xl">
        <AlertDialogTitle className="sr-only">Payment options</AlertDialogTitle>
        <AlertDialogDescription className="sr-only">
          Why this payment could not start and other ways to complete it.
        </AlertDialogDescription>
        {props.isOpen && <PaymentGuidanceCard {...props} inDialog />}
      </AlertDialogContent>
    </AlertDialog>
  );
}
