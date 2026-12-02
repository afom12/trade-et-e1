import { cookies, headers } from "next/headers";
import { auth } from "@/lib/auth";
import {
  isSellerTestCheckoutEnabled,
  SELLER_TEST_CHECKOUT_COOKIE,
  verifySellerTestCheckoutGrant,
} from "@/lib/stripe-test-checkout";

export async function hasSellerTestPaymentFor(pathname: string) {
  if (!isSellerTestCheckoutEnabled()) return true;
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) return false;
  const token = (await cookies()).get(SELLER_TEST_CHECKOUT_COOKIE)?.value;
  const grant = verifySellerTestCheckoutGrant(token);
  if (!grant || grant.userId !== session.user.id) return false;
  try {
    return new URL(grant.destination, "https://local.test").pathname === pathname;
  } catch {
    return false;
  }
}
