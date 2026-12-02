import { notFound } from "next/navigation";

import {
  AdminCompanySetupJourney,
  type SetupPostingAccess,
} from "@/components/admin-company-setup-journey";
import { getCompanyReadiness, type ReadinessStepId } from "@/lib/company-readiness";
import { getMarketplacePostingAccess } from "@/lib/marketplace-posting-access";
import type { Marketplace } from "@/lib/new-pkgcontroller/policy";
import prisma from "@/lib/prisma";
import { requireAdminPage } from "@/lib/require-admin";

const MARKETPLACE_LABEL: Record<Marketplace, string> = {
  INTERNATIONAL_B2B: "International B2B",
  AFRICA_B2B: "Africa Regional",
  GLOBAL_MARKET: "Global Market",
  LOCAL_B2B: "Local B2B",
  LOCAL_SHOP: "Local Market",
};

/** Marketplaces an admin-posted product can go to, by the company's track (see the post-product page). */
const TRACK_MARKETPLACES: Record<"b2b" | "local", Marketplace[]> = {
  b2b: ["INTERNATIONAL_B2B", "AFRICA_B2B", "GLOBAL_MARKET"],
  local: ["LOCAL_SHOP", "LOCAL_B2B"],
};

const STEP_IDS: ReadinessStepId[] = [
  "brand",
  "media",
  "operations",
  "export",
  "credibility",
  "contact",
  "owner",
  "products",
  "verification",
];

/** Dates are formatted here, in one time zone, so server and client agree. */
const formatDate = (date: Date) =>
  date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Addis_Ababa" });

export default async function AdminSupplierSetupPage({
  params,
  searchParams,
}: {
  params: Promise<{ companyId: string }>;
  searchParams: Promise<{ step?: string }>;
}) {
  await requireAdminPage();
  const [{ companyId }, { step }] = await Promise.all([params, searchParams]);

  const company = await prisma.company.findUnique({
    where: { id: companyId },
    include: { verification: { select: { status: true } } },
  });
  if (!company) notFound();

  const productWhere = { companyId: company.id };
  const [owners, b2bApproved, localApproved, b2bPending, localPending, access] = await Promise.all([
    prisma.companyMember.findMany({
      where: { companyId: company.id, role: "OWNER", status: "ACTIVE" },
      select: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.b2bProduct.count({ where: { ...productWhere, status: "APPROVED" } }),
    prisma.localProduct.count({ where: { ...productWhere, status: "APPROVED" } }),
    prisma.b2bProduct.count({ where: { ...productWhere, status: "PENDING" } }),
    prisma.localProduct.count({ where: { ...productWhere, status: "PENDING" } }),
    getMarketplacePostingAccess(company.id),
  ]);

  const readiness = getCompanyReadiness({
    ...company,
    activeOwners: owners.length,
    approvedProducts: b2bApproved + localApproved,
  });

  const kind = company.businessTrack === "local_ecommerce" ? "local" : "b2b";
  const posting: SetupPostingAccess[] = TRACK_MARKETPLACES[kind].map((marketplace) => {
    const a = access[marketplace];
    return {
      marketplace,
      label: MARKETPLACE_LABEL[marketplace],
      canPost: a.canPost,
      used: a.used,
      maxListings: a.maxListings,
      remaining: a.remaining,
      expiresOn: a.expiresAt ? formatDate(a.expiresAt) : null,
      trial: a.trial ? { status: a.trial.status, endsOn: formatDate(a.trial.endsAt) } : null,
    };
  });

  // Open the requested step, else the first step with a required gap, else the first unfinished one.
  const requested = STEP_IDS.find((id) => id === step);
  const initialStep =
    requested ??
    readiness.steps.find((s) => s.items.some((item) => item.required && !item.done))?.id ??
    readiness.steps.find((s) => !s.done)?.id ??
    "brand";

  return (
    <AdminCompanySetupJourney
      initialStep={initialStep}
      readiness={readiness}
      owners={owners.map((o) => ({ name: o.user.name, email: o.user.email }))}
      products={{ approved: b2bApproved + localApproved, pending: b2bPending + localPending }}
      posting={posting}
      company={{
        id: company.id,
        legalName: company.legalName,
        displayName: company.displayName,
        registrationNo: company.registrationNo,
        tinNumber: company.tinNumber,
        countryCode: company.countryCode,
        region: company.region,
        city: company.city,
        addressLine1: company.addressLine1,
        addressLine2: company.addressLine2,
        phone: company.phone,
        email: company.email,
        website: company.website,
        tagline: company.tagline,
        description: company.description,
        logoUrl: company.logoUrl,
        bannerUrl: company.bannerUrl,
        aboutImageUrl: company.aboutImageUrl,
        yearEstablished: company.yearEstablished,
        employeeCount: company.employeeCount,
        facilitiesCount: company.facilitiesCount,
        operatingHours: company.operatingHours,
        onTimeDeliveryRate: company.onTimeDeliveryRate,
        exportMarkets: company.exportMarkets,
        exportCapabilities: company.exportCapabilities,
        companyUpdates: company.companyUpdates,
        certifications: company.certifications,
        whyBuyReasons: company.whyBuyReasons,
        shippingTerms: company.shippingTerms,
        packagingDetails: company.packagingDetails,
        oemCapability: company.oemCapability,
        paymentTerms: company.paymentTerms,
        verificationStatus: company.verification?.status ?? "NOT_SUBMITTED",
        businessTrack: company.businessTrack,
        status: company.status,
        isTrustBadge: company.isTrustBadge,
        locked: Boolean(company.suspendedAt),
      }}
    />
  );
}
