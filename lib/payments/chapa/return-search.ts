/**
 * Parses checkout-return parameters, including legacy Chapa redirects where
 * query separators arrived as the literal HTML entity `&amp;`.
 */
export function parsePaymentReturnSearch(search: string) {
  return new URLSearchParams(search.replace(/&amp;/gi, "&"));
}

/** Chapa's transaction reference from a return address (`trx_ref` or `tx_ref`). */
export function referenceFromReturnUrl(rawUrl: string): string | null {
  const query = rawUrl.split("#")[0].split("?").slice(1).join("?");
  if (!query) return null;
  const params = parsePaymentReturnSearch(query);
  return params.get("trx_ref") ?? params.get("tx_ref");
}

/** The receipt page for a Chapa payment. */
export function chapaReceiptPath(reference: string) {
  return `/payment/success?ref=${encodeURIComponent(reference)}`;
}
