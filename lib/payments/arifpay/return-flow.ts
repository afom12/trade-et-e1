export function resolveArifpayReturnDestination(
  intent: {
    nonce: string;
    purpose: string;
    status: string;
    returnPath: string;
  },
): string {
  if (intent.purpose === "SELLER_ONBOARDING" && intent.status === "SUCCEEDED") {
    const [path, query = ""] = intent.returnPath.split("#")[0].split("?");
    const search = new URLSearchParams(query);
    search.set("arifpay_nonce", intent.nonce);
    return `${path}?${search.toString()}`;
  }
  if (intent.purpose === "SELLER_ONBOARDING") {
    return "/seller-package-checkout?status=cancelled";
  }

  const base = intent.returnPath && intent.returnPath.startsWith("/") ? intent.returnPath : "/packages";
  const [path, query = ""] = base.split("#")[0].split("?");
  const search = new URLSearchParams(query);
  search.set(
    "payment",
    intent.status === "SUCCEEDED"
      ? "success"
      : intent.status === "NEEDS_REVIEW" || intent.status === "PENDING"
        ? "pending"
        : "cancelled",
  );
  search.set("payment_provider", "arifpay");
  search.set("arifpay_nonce", intent.nonce);
  return `${path}?${search.toString()}`;
}
