import { headers } from "next/headers";
import { requireAuthPage } from "@/lib/require-auth";

export default async function OnboardingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const requestHeaders = await headers();
  // Extract the full onboarding path from the incoming request URL so the
  // auth redirect preserves it as callbackUrl.  This lets unauthenticated
  // users resume at exactly the onboarding page they intended to reach.
  const rawUrl = requestHeaders.get("x-url") ?? "";
  let callbackPath = "/onboarding/international-b2b";
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      callbackPath = `${parsed.pathname}${parsed.search}`;
    } catch {
      // ignore malformed URLs — fall back to default
    }
  }

  await requireAuthPage(callbackPath);

  return children;
}
