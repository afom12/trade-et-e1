"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRight, ClipboardList } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { getInquiryAuthUrl } from "@/lib/inquiry-auth";

const RFQ_PATH = "/demands/new";
const subscribeToHydration = () => () => {};

/**
 * Mobile/tablet one-line callout to the Request for Quotation (RFQ) form.
 * Posting an RFQ requires an account (POST /api/demands uses requireAuthApi),
 * so signed-out visitors go through sign-in and return to the form.
 */
export function MobileRfqCallout() {
  const { data: session } = authClient.useSession();
  // The server render has no browser session; keep the first client render identical.
  const hasHydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
  const href = hasHydrated && session?.user ? RFQ_PATH : getInquiryAuthUrl("sign-in", RFQ_PATH);

  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-[20px] border border-[#e1eee4] bg-gradient-to-r from-[#eef7f1] to-[#f6faf7] p-3.5 shadow-[0_4px_14px_-10px_rgba(18,75,48,0.35)] transition hover:border-[#124b30]/30 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#144f33] focus-visible:ring-offset-2 lg:hidden"
    >
      <span
        aria-hidden="true"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#124b30] text-[#b8f249] shadow-[0_4px_10px_-4px_rgba(18,75,48,0.6)]"
      >
        <ClipboardList className="h-5 w-5" strokeWidth={1.8} />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-bold leading-tight text-[#142018]">
          Can&apos;t find what you need?
        </span>
        <span className="mt-0.5 block text-[12px] leading-snug text-[#5f6b65]">
          Post a request and get quotes from verified suppliers
        </span>
      </span>

      <span
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#142018] shadow-[0_1px_4px_rgba(0,0,0,0.08)] transition group-hover:bg-[#124b30] group-hover:text-white"
      >
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}
