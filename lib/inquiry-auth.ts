export function getInquiryAuthUrl(
  entry: "sign-in" | "sign-up",
  callbackPath: string
): string {
  const safeCallback =
    callbackPath.startsWith("/") && !callbackPath.startsWith("//")
      ? callbackPath
      : "/";

  return `/${entry}?callbackUrl=${encodeURIComponent(safeCallback)}`;
}

export function redirectToInquirySignIn(): void {
  const callbackPath = `${window.location.pathname}${window.location.search}`;
  window.location.assign(getInquiryAuthUrl("sign-in", callbackPath));
}
