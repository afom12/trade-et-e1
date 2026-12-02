"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Printer } from "lucide-react";
import { clearStartedChapaCheckout } from "@/lib/payments/chapa/checkout-tab";

/** While confirming, re-check this often, for at most this many times (about 2 minutes). */
const RECHECK_MS = 4_000;
const MAX_RECHECKS = 30;

/** Re-checks a payment that is still confirming; offers printing once paid. */
export function PaymentReceiptActions({ pending }: { pending: boolean }) {
  const router = useRouter();
  const [checks, setChecks] = useState(0);

  // The checkout is resolved: the payment page must not re-check it on return.
  useEffect(() => clearStartedChapaCheckout(), []);

  useEffect(() => {
    if (!pending || checks >= MAX_RECHECKS) return;
    const timer = window.setTimeout(() => {
      setChecks((value) => value + 1);
      router.refresh();
    }, RECHECK_MS);
    return () => window.clearTimeout(timer);
  }, [checks, pending, router]);

  if (pending) {
    return (
      <p className="text-center text-xs text-slate-500 dark:text-slate-400">
        {checks >= MAX_RECHECKS
          ? "Still confirming. You can safely leave this page: you won't be charged twice, and we'll notify you as soon as it's confirmed."
          : "This page updates by itself. Please don't pay again."}
      </p>
    );
  }
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 print:hidden dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
    >
      <Printer className="h-4 w-4" /> Print receipt
    </button>
  );
}
