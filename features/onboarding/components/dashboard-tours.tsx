"use client";

import { useMemo } from "react";
import { usePathname } from "next/navigation";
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

function sellerOverviewSteps(track: "b2b" | "local"): TourStep[] {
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

const SELLER_PAGE_GUIDES: Record<
  string,
  { title: string; body: string; nav: string | null }
> = {
  "post-product": {
    title: "Publish a product",
    body: "Complete the product steps carefully. Your package controls listing availability, and submitted products enter the review workflow before marketplace publication.",
    nav: "post-product",
  },
  listings: {
    title: "Manage your product listings",
    body: "Review listing status, edit product information, and keep pricing and availability current from this page.",
    nav: "listings",
  },
  "leads-inbox": {
    title: "Respond to buyer leads",
    body: "Open enquiries, review what the buyer needs, and respond promptly so opportunities remain active.",
    nav: "leads-inbox",
  },
  "my-requests": {
    title: "Track your requests",
    body: "This page collects requests made by this company and shows their latest progress.",
    nav: null,
  },
  packages: {
    title: "Manage the company package",
    body: "Compare the live packages configured by administrators. Card payments use Stripe and activate only after the verified payment webhook succeeds; an active package is not charged again before expiry.",
    nav: "packages",
  },
  "company-profile": {
    title: "Keep the company profile complete",
    body: "Maintain accurate business, contact, and marketplace information so buyers can understand and contact your company.",
    nav: "company-profile",
  },
  documents: {
    title: "Submit verification documents",
    body: "Upload current registration, licence, and tax documents. Administrators use these records during company verification.",
    nav: "documents",
  },
  "verification-status": {
    title: "Follow verification progress",
    body: "Review the latest verification decision and any action required before your company can receive verified status.",
    nav: "verification",
  },
};

function SellerDashboardRouteTour({ track }: { track: "b2b" | "local" }) {
  const pathname = usePathname();
  const basePath =
    track === "b2b" ? "/mydashboard/international-b2b" : "/mydashboard/local";
  const tourBase = track === "b2b" ? "seller.b2b" : "seller.local";
  const selectorBase = track === "b2b" ? "international-b2b" : "local";
  const page = pathname.slice(basePath.length).replace(/^\/|\/$/g, "");
  const guide = SELLER_PAGE_GUIDES[page];

  const steps = useMemo<TourStep[]>(() => {
    if (!guide) return sellerOverviewSteps(track);

    return [
      ...(guide.nav
        ? [{
            selector: `[data-tour="${selectorBase}-${guide.nav}"]`,
            title: guide.title,
            body: "You can return to this workflow from this dashboard menu item.",
            placement: "right" as const,
          }]
        : []),
      {
        selector: '[data-tour="page-content"]',
        title: guide.title,
        body: guide.body,
        placement: "top" as const,
      },
    ];
  }, [guide, selectorBase, track]);

  return (
    <DashboardTour
      tourKey={`${tourBase}.${page || "overview"}.v1`}
      heading={track === "b2b" ? "International supplier guide" : "Local supplier guide"}
      steps={steps}
    />
  );
}

export function InternationalB2BDashboardTour() {
  return <SellerDashboardRouteTour track="b2b" />;
}

export function LocalSellerDashboardTour() {
  return <SellerDashboardRouteTour track="local" />;
}

const ADMIN_PAGE_GUIDES: Record<string, { title: string; body: string }> = {
  overview: {
    title: "Admin operations overview",
    body: "Use this dashboard to monitor platform activity and open the management workflow that needs attention.",
  },
  leads: {
    title: "Manage customer leads",
    body: "Review new sourcing and package enquiries, record follow-up progress, and keep lead statuses current.",
  },
  users: {
    title: "Manage users",
    body: "Search user accounts and apply only the roles or account actions required for their responsibilities.",
  },
  roles: {
    title: "Manage administrative roles",
    body: "Create and maintain role assignments carefully because they control access to protected operations.",
  },
  verifications: {
    title: "Review company verification",
    body: "Inspect company information and document checks before approving or rejecting a verification request.",
  },
  products: {
    title: "Moderate products",
    body: "Review submitted listings and approve only complete, accurate products for marketplace publication.",
  },
  "service-packages": {
    title: "Configure packages",
    body: "Manage package prices, service tracks, audiences, listing limits, features, and availability. Customer package pages use this live catalog.",
  },
  subscriptions: {
    title: "Manage package subscriptions",
    body: "Monitor Local and International subscriptions separately. Stripe-confirmed payments activate automatically; only pending sales-assisted requests require approval.",
  },
  "supplier-access": {
    title: "Manage supplier access",
    body: "Review buyer sourcing packages and control which verified supplier contacts are unlocked within the purchased allowance.",
  },
};

export function AdminDashboardTour() {
  const pathname = usePathname();
  const pageKey = pathname === "/dashboard"
    ? "overview"
    : pathname.startsWith("/dashboard/users/roles")
      ? "roles"
      : pathname.startsWith("/dashboard/company-verifications")
        ? "verifications"
        : pathname === "/dashboard/packages"
          ? "subscriptions"
        : pathname.split("/")[2] || "overview";
  const guide = ADMIN_PAGE_GUIDES[pageKey] ?? ADMIN_PAGE_GUIDES.overview;
  const steps = useMemo<TourStep[]>(
    () => [{
      selector: '[data-tour="page-content"]',
      title: guide.title,
      body: guide.body,
      placement: "top",
    }],
    [guide]
  );

  return (
    <DashboardTour
      tourKey={`admin.${pageKey}.v1`}
      heading="Admin guide"
      steps={steps}
    />
  );
}
