"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, X } from "lucide-react";
import Link from "next/link";
import { parsePaymentReturnSearch } from "@/lib/payments/chapa/return-search";

/** Chapa outcomes that mean no payment was taken. */
const UNPAID_CHAPA_STATUSES = new Set(["CANCELLED", "FAILED", "EXPIRED", "REFUNDED"]);

type Phase = "idle" | "activating" | "active" | "slow" | "cancelled";

/** The webhook usually lands within a couple of seconds; give it a fair window. */
const POLL_INTERVAL_MS = 2000;
const MAX_POLL_MS = 30000;

type PackagePaymentStatusProps = {
  /** Called once the purchased package is confirmed ACTIVE, so the host page can refetch. */
  onActivated?: () => void;
  /** Safe in-app destination for returning to the feature that prompted purchase. */
  continueHref?: string | null;
  /** Button text for `continueHref`. */
  continueLabel?: string;
  /**
   * Overrides how activation is confirmed. Defaults to the legacy
   * /api/packages/me check; Package Manager purchases pass a checker for the
   * `subscriptionId` Stripe returns with.
   */
  checkActivation?: (ids: { packageId: string | null; subscriptionId: string | null }) => Promise<boolean>;
};

async function legacyActivationCheck({ packageId }: { packageId: string | null }) {
  const res = await fetch("/api/packages/me", { cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  const subscriptions: Array<{ packageId: string; status: string }> = data.subscriptions ?? [];
  // Without a packageId (older links) any newly ACTIVE package counts.
  return packageId
    ? subscriptions.some((s) => s.packageId === packageId && s.status === "ACTIVE")
    : subscriptions.some((s) => s.status === "ACTIVE");
}

/**
 * Handles the return leg of Stripe checkout.
 *
 * Stripe sends the buyer back before the `checkout.session.completed` webhook
 * has necessarily been processed, so landing straight on an unchanged pricing
 * grid makes a successful payment look like it failed. This polls until the
 * subscription actually flips to ACTIVE and reports honestly if it doesn't.
 */
export function PackagePaymentStatus({
  onActivated,
  continueHref,
  continueLabel = "Continue to supplier directory",
  checkActivation,
}: PackagePaymentStatusProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [checkoutReturn, setCheckoutReturn] = useState<{
    payment: string | null;
    packageId: string | null;
    subscriptionId: string | null;
    provider: string | null;
    transactionReference: string | null;
  }>({ payment: null, packageId: null, subscriptionId: null, provider: null, transactionReference: null });

  useEffect(() => {
    const params = parsePaymentReturnSearch(window.location.search);
    const payment = params.get("payment");
    const packageId = params.get("packageId");
    const subscriptionId = params.get("subscriptionId");
    const provider = params.get("payment_provider");
    const transactionReference = params.get("tx_ref");
    setTimeout(() => {
      setIsMounted(true);
      setCheckoutReturn({ payment, packageId, subscriptionId, provider, transactionReference });
    }, 0);
  }, []);

  const [activation, setActivation] = useState<"polling" | "active" | "slow" | "unpaid">("polling");
  const [dismissed, setDismissed] = useState(false);
  // Held in a ref so a new inline callback from the parent doesn't restart the
  // polling effect mid-activation.
  const onActivatedRef = useRef(onActivated);
  useEffect(() => {
    onActivatedRef.current = onActivated;
  }, [onActivated]);
  const checkActivationRef = useRef(checkActivation ?? legacyActivationCheck);
  useEffect(() => {
    checkActivationRef.current = checkActivation ?? legacyActivationCheck;
  }, [checkActivation]);

  /** Drops the payment params so a refresh doesn't replay this banner. */
  const cleanUrl = useCallback(() => {
    // Normalize legacy `&amp;` separators first so all payment fields can be
    // removed instead of remaining embedded in the companyId value.
    const url = new URL(window.location.href.replace(/&amp;/gi, "&"));
    let changed = false;
    for (const key of ["payment", "packageId", "subscriptionId", "session_id", "payment_provider", "tx_ref"]) {
      if (url.searchParams.has(key)) {
        url.searchParams.delete(key);
        changed = true;
      }
    }
    if (changed) {
      window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
    }
  }, []);

  useEffect(() => {
    if (!isMounted) return;
    const { payment, packageId, subscriptionId, provider, transactionReference } = checkoutReturn;
    if (payment !== "success" && payment !== "processing" && payment !== "cancelled") return;

    // Safe to strip immediately: the starting phase was already captured above,
    // so a refresh won't replay the banner but this render still shows it.
    cleanUrl();
    if (payment === "cancelled") return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const startedAt = Date.now();

    const poll = async () => {
      if (cancelled) return;
      try {
        const isChapa = provider === "chapa" && transactionReference;
        let activated = false;
        if (isChapa) {
          const response = await fetch(
            `/api/payments/chapa/verify/${encodeURIComponent(transactionReference)}`,
            { cache: "no-store" },
          );
          const data = await response.json().catch(() => ({}));
          activated = response.ok && data.status === "SUCCEEDED";
          // Not paid after all (older return links): never claim a payment was received.
          if (response.ok && UNPAID_CHAPA_STATUSES.has(data.status) && !cancelled) {
            setActivation("unpaid");
            return;
          }
        } else {
          activated = await checkActivationRef.current({ packageId, subscriptionId });
        }

        if (activated && !cancelled) {
          setActivation("active");
          onActivatedRef.current?.();
          return;
        }
      } catch (err) {
        console.error("Failed to confirm package activation:", err);
      }

      if (cancelled) return;
      if (Date.now() - startedAt >= MAX_POLL_MS) {
        setActivation("slow");
        return;
      }
      timer = setTimeout(poll, POLL_INTERVAL_MS);
    };

    poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isMounted, checkoutReturn, cleanUrl]);

  const phase: Phase =
    checkoutReturn.payment === "cancelled" || activation === "unpaid"
      ? "cancelled"
      : checkoutReturn.payment === "success" || checkoutReturn.payment === "processing"
        ? activation === "polling"
          ? "activating"
          : activation
        : "idle";

  if (phase === "idle" || dismissed) return null;

  const tone = {
    activating: "border-sky-300 bg-sky-50 dark:border-sky-800 dark:bg-sky-950/40",
    active: "border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40",
    slow: "border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40",
    cancelled: "border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-900/60",
  }[phase];

  const icon = {
    activating: <Loader2 className="h-5 w-5 shrink-0 animate-spin text-sky-600" />,
    active: <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />,
    slow: <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />,
    cancelled: <AlertCircle className="h-5 w-5 shrink-0 text-slate-500" />,
  }[phase];

  const heading = {
    activating: "Payment received — activating your package…",
    active: "Your package is active",
    slow: "Payment received — activation is taking longer than usual",
    cancelled: "Checkout cancelled",
  }[phase];

  const body = {
    activating: "This usually takes a few seconds. You can stay on this page.",
    active: "Everything included in your package is available now.",
    slow: "Your payment went through and we have it on record. If access hasn't appeared in a few minutes, contact our sourcing desk on +251 904 944 444 and we'll activate it manually.",
    cancelled: "No payment was taken. You can pick a package again whenever you're ready.",
  }[phase];

  return (
    <div
      role="status"
      aria-live="polite"
      className={`relative mx-auto flex w-full max-w-3xl items-start gap-3 rounded-2xl border p-4 shadow-xs ${tone}`}
    >
      {icon}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-slate-900 dark:text-white">{heading}</p>
        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{body}</p>
        {phase === "active" && continueHref && (
          <Link
            href={continueHref}
            className="mt-2 inline-flex rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
          >
            {continueLabel}
          </Link>
        )}
      </div>
      {(phase === "active" || phase === "cancelled" || phase === "slow") && (
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss"
          className="shrink-0 rounded-full p-1 text-slate-400 transition hover:bg-black/5 hover:text-slate-600 dark:hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
