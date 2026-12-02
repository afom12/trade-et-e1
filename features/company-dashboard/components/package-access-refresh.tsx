"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { SELLER_PACKAGES_CHANGED_EVENT } from "@/lib/seller-packages-events";

/**
 * Reload server-derived posting gates and package counts after approval, when
 * an active term ends, and after a post is created, archived or deleted.
 */
export function PackageAccessRefresh({ pending, nextExpiry }: { pending: boolean; nextExpiry: string | null }) {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => router.refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener(SELLER_PACKAGES_CHANGED_EVENT, refresh);
    const timer = window.setInterval(() => {
      if (pending || (nextExpiry && Date.now() >= Date.parse(nextExpiry))) refresh();
    }, 15000);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener(SELLER_PACKAGES_CHANGED_EVENT, refresh);
      window.clearInterval(timer);
    };
  }, [pending, nextExpiry, router]);
  return null;
}
