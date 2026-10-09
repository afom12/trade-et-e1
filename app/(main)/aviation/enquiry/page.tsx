import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { AVIATION_NOTICE, parseAviationRequestType } from "@/features/aviation/aviation-config";
import { AviationEnquiryForm } from "@/features/aviation/components/aviation-enquiry-form";
import { loadApprovedAviationListing } from "@/features/aviation/server/aviation-listings";

export const metadata: Metadata = {
  title: "Aviation Enquiry | Aviation & Aircraft Hub | TradeEthiopia",
  description: "Submit an aircraft requirement, list an aviation opportunity, or enquire about an approved listing. Every submission is reviewed by a TradeEthiopia administrator.",
};

const headings = {
  requirement: "Submit Aircraft Requirement",
  listing: "List an Opportunity",
  enquiry: "Enquire About a Listing",
} as const;

export default async function AviationEnquiryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const requestType = parseAviationRequestType(first(params.type));
  const listingParam = first(params.listing)?.trim();

  let listing: { id: string; title: string } | null = null;
  if (listingParam && /^[a-zA-Z0-9_-]{1,64}$/.test(listingParam)) {
    try {
      const found = await loadApprovedAviationListing(listingParam);
      listing = found ? { id: found.id, title: found.title } : null;
    } catch (error) {
      console.error("Failed to load aviation listing for enquiry:", error);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 pb-10">
      <div className="mx-auto max-w-3xl px-4 pt-5 sm:px-6">
        <Link href="/aviation" className="inline-flex min-h-11 items-center gap-1.5 text-xs text-slate-500 transition hover:text-[#1565C0]">
          <ArrowLeft className="size-3.5" aria-hidden="true" /> Aviation &amp; Aircraft
        </Link>
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#1565C0]">Business Hub · Sector</p>
        <h1 className="mt-1 text-2xl font-bold text-[#0c244b] sm:text-3xl">{headings[requestType]}</h1>
        <p className="mt-1 text-sm text-slate-500">
          One form for requirements, listings and questions. A TradeEthiopia administrator reviews every submission.
        </p>
        <div className="mt-5">
          <AviationEnquiryForm key={`${requestType}-${listing?.id ?? ""}`} initialType={requestType} listing={listing} />
        </div>
        <p className="mt-5 text-xs leading-5 text-slate-500">{AVIATION_NOTICE}</p>
      </div>
    </main>
  );
}
