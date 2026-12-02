"use client";

import { useCallback, useEffect } from "react";
import {
  chapaReturnPath,
  clearStartedChapaCheckout,
  readStartedChapaCheckout,
  rememberStartedChapaCheckout,
} from "@/lib/payments/chapa/checkout-tab";

/** Body of a Chapa initialize response. */
export type ChapaCheckoutStart = { checkoutUrl: string; transactionReference?: unknown };

const currentPage = () => window.location.pathname;

/**
 * A payer back on this page from Chapa without going through the Return URL
 * (phone Back, Chapa's "Go back") is sent through the return route, which
 * settles a paid checkout or closes an unpaid one, then shows the right page.
 */
function useChapaReturnCheck() {
  useEffect(() => {
    const check = () => {
      const started = readStartedChapaCheckout(currentPage());
      if (!started) return;
      clearStartedChapaCheckout();
      // Already redirected here by the return route: nothing left to check.
      const search = new URLSearchParams(window.location.search);
      if (search.get("status") === "cancelled" || search.has("payment")) return;
      window.location.replace(chapaReturnPath(started.reference));
    };
    check();
    // Back can restore this page from the browser cache without reloading it.
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) check();
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);
}

/**
 * Opens Chapa's hosted checkout in this tab. Chapa returns the payer to the
 * Return URL after its receipt; the return route then shows the receipt and
 * the next step (business details or the seller dashboard).
 */
export function useChapaCheckoutTab() {
  useChapaReturnCheck();
  const launch = useCallback((start: ChapaCheckoutStart) => {
    if (typeof start.transactionReference === "string") {
      rememberStartedChapaCheckout(start.transactionReference, currentPage());
    }
    window.location.assign(start.checkoutUrl);
  }, []);
  return { launch };
}
