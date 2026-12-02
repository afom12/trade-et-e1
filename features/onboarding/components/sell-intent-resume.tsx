"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { readSellIntent } from "@/lib/sell-intent";

const BecomeSellerModal = dynamic(() =>
  import("@/features/buyer-dashboard/components/become-seller-modal").then((module) => module.BecomeSellerModal),
);

/**
 * Opens the Sell journey when the page URL carries the Sell intent (after a
 * signed-out visitor signed in from Sell, or from a seller track link), then
 * removes the flag so a refresh or Back does not reopen it.
 */
export function SellIntentResume() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const intent = readSellIntent(searchParams.toString());
  const [journey, setJourney] = useState<{ markets?: string[] } | null>(null);

  // Opened during render on the intent's arrival, like the modal's own open sync.
  if (intent && !journey) setJourney({ markets: intent.market ? [intent.market] : undefined });

  const rest = intent?.rest;
  const hasIntent = Boolean(intent);
  useEffect(() => {
    if (!hasIntent) return;
    router.replace(rest ? `${pathname}?${rest}` : pathname, { scroll: false });
  }, [hasIntent, pathname, rest, router]);

  if (!journey) return null;
  return <BecomeSellerModal isOpen onClose={() => setJourney(null)} initialSelectedMarkets={journey.markets} />;
}
