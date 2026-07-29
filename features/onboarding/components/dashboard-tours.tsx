"use client";

import { DashboardTour, type TourStep } from "./dashboard-tour";

/* ── Buyer ── */

const BUYER_STEPS: TourStep[] = [
  {
    selector: '[data-tour="buyer-browse"]',
    title: "Find what you need",
    body: "Start here to browse verified suppliers and their products across our marketplaces.",
    placement: "bottom",
  },
  {
    selector: '[data-tour="buyer-post-rfq"]',
    title: "Post a request",
    body: "Tell us what you're sourcing and we'll route it to matching suppliers. This is the fastest way to get quotes.",
    placement: "bottom",
  },
  {
    selector: '[data-tour="buyer-requests"]',
    title: "Track your requests here",
    body: "Every request you send appears in this table, with its current status.",
    placement: "top",
  },
  {
    selector: '[data-tour="buyer-saved"]',
    title: "Products you've saved",
    body: "Tap the heart on any product while browsing and it lands here, ready to request a quote.",
    placement: "top",
  },
  {
    selector: '[data-tour="buyer-sell"]',
    title: "Want to sell too?",
    body: "Register your business to become a supplier and start listing your own products.",
    placement: "bottom",
  },
];

export function BuyerDashboardTour() {
  return <DashboardTour tourKey="buyer.v2" heading="Buyer guide" steps={BUYER_STEPS} />;
}

/* ── Sellers ── */

function sellerSteps(track: "b2b" | "local"): TourStep[] {
  const base = track === "b2b" ? "international-b2b" : "local";
  const audience = track === "b2b" ? "international buyers" : "local wholesale buyers";

  return [
    {
      selector: `[data-tour="${base}-post-product"]`,
      title: "List your first product",
      body: `Create a listing here. Our team reviews each one before it goes live to ${audience}.`,
      placement: "right",
    },
    {
      selector: `[data-tour="${base}-listings"]`,
      title: "Manage your listings",
      body: "Everything you've posted lives here — edit, update pricing, or remove a listing anytime.",
      placement: "right",
    },
    {
      selector: `[data-tour="${base}-leads-inbox"]`,
      title: "Buyer enquiries land here",
      body: "Open a lead and reply directly. The buyer sees your message and gets an email, so the deal stays on the platform.",
      placement: "right",
    },
    {
      selector: `[data-tour="${base}-documents"]`,
      title: "Upload your documents",
      body: "Add your trade license, business registration and TIN. Your company can't be verified without them.",
      placement: "right",
    },
    {
      selector: `[data-tour="${base}-verification"]`,
      title: "Track your verification",
      body: "See exactly where your application stands. We'll email you the moment a decision is made.",
      placement: "right",
    },
    {
      selector: `[data-tour="${base}-company-profile"]`,
      title: "Keep your details current",
      body: "Buyers contact you on the phone and email saved here, so make sure they're right. You can edit them anytime.",
      placement: "right",
    },
    {
      selector: `[data-tour="${base}-packages"]`,
      title: "Grow with a package",
      body: "Packages unlock more listings, verified buyer leads and expo visibility. Request one and our team will get in touch.",
      placement: "right",
    },
  ];
}

export function InternationalB2BDashboardTour() {
  return (
    <DashboardTour tourKey="seller.b2b.v2" heading="Supplier guide" steps={sellerSteps("b2b")} />
  );
}

export function LocalSellerDashboardTour() {
  return (
    <DashboardTour tourKey="seller.local.v2" heading="Supplier guide" steps={sellerSteps("local")} />
  );
}
