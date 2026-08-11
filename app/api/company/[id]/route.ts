import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  computeResponseMetrics,
  formatDocumentType,
  parseCompanyUpdates,
  parseExportMarkets,
  parseLabelledEntries,
  parseLines,
} from "@/lib/company-profile";
import { getAuthSession } from "@/lib/require-auth";
import {
  getBuyerSupplierQuota,
  mapBusinessTrackToBuyerPackageTrack,
} from "@/lib/supplier-access";
import { isAdminUser } from "@/lib/require-admin";
import { canBuyerViewSupplierProfiles } from "@/lib/buyer-access";
import { deriveCompanyProfileDefaults } from "@/lib/company-profile-defaults";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * Contact details are a paid unlock, so they are masked here rather than in the
 * UI — a client-side mask still ships the real value in the JSON payload, which
 * makes the paywall trivially bypassable with devtools.
 */
function maskPhone(phone: string | null) {
  if (!phone) return null;
  return `${phone.slice(0, Math.min(6, phone.length))}••• •••`;
}

function maskEmail(email: string | null) {
  if (!email) return null;
  const [name, domain] = email.split("@");
  if (!domain) return "•••••";
  return `${name.slice(0, 2)}•••@${domain}`;
}

function maskWebsite(website: string | null) {
  if (!website) return null;
  return "••••••••••";
}

/**
 * Public company storefront data.
 *
 * Everything returned here is either stored by the company through its profile
 * editor or derived from its real activity (approved listings, its lead inbox,
 * buyer reviews, verified documents). Fields the company has not filled in come
 * back null/empty so the storefront can hide the section — no placeholder copy
 * is substituted, because a buyer reading this page treats it as fact.
 */
export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;

  const companyInclude = {
    verification: true,
    documents: {
      where: { status: "APPROVED" as const },
      orderBy: { createdAt: "desc" as const },
      select: {
        id: true,
        type: true,
        status: true,
        originalFileName: true,
        issueDate: true,
        expiryDate: true,
        createdAt: true,
      },
    },
    b2bProducts: {
      where: { status: "APPROVED" as const },
      orderBy: { createdAt: "desc" as const },
      take: 24,
      select: {
        id: true,
        productName: true,
        slug: true,
        description: true,
        price: true,
        currency: true,
        quantity: true,
        image: true,
      },
    },
    localProducts: {
      where: { status: "APPROVED" as const },
      orderBy: { createdAt: "desc" as const },
      take: 24,
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        price: true,
        image: true,
      },
    },
    subscriptions: {
      where: { status: "ACTIVE" as const, endDate: { gte: new Date() } },
      take: 1,
      include: { package: true },
    },
    reviews: {
      orderBy: { createdAt: "desc" as const },
      take: 20,
    },
    _count: {
      select: {
        // Only approved listings are publicly visible, so only those are counted.
        b2bProducts: { where: { status: "APPROVED" as const } },
        localProducts: { where: { status: "APPROVED" as const } },
        members: true,
        reviews: true,
      },
    },
  };

  try {
    // The overwhelming majority of lookups pass the real company id (every
    // internal link builds /company/${company.id}) — try that as a direct,
    // PK-indexed lookup first. legalName/displayName have no index and
    // Prisma's insensitive-mode equals compiles to ILIKE, which an OR across
    // an indexed and two unindexed columns can force into a full table scan.
    // Falling back only on a miss keeps that scan rare instead of universal.
    const company =
      (await prisma.company.findUnique({ where: { id }, include: companyInclude })) ??
      (await prisma.company.findFirst({
        where: {
          OR: [
            { legalName: { equals: id, mode: "insensitive" } },
            { displayName: { equals: id, mode: "insensitive" } },
          ],
        },
        include: companyInclude,
      }));

    if (!company) {
      return NextResponse.json({ error: "Company profile not found." }, { status: 404 });
    }

    // Response performance is measured from the company's own inbox: an
    // inquiry counts as answered once the company has replied to it. Capped
    // and ordered to the most recent inquiries — a "recent responsiveness"
    // metric over the whole history either way, but bounded so a long-lived
    // company's entire lead history isn't refetched on every profile view.
    // Independent of each other and of the auth session, so all three run
    // concurrently rather than as sequential round trips.
    const [inquiries, reviewAggregate, session] = await Promise.all([
      prisma.lead.findMany({
        where: { targetCompanyId: company.id },
        orderBy: { createdAt: "desc" },
        take: 500,
        select: {
          createdAt: true,
          replies: {
            where: { authorCompanyId: company.id },
            orderBy: { createdAt: "asc" },
            take: 1,
            select: { createdAt: true },
          },
        },
      }),
      prisma.companyReview.aggregate({
        where: { companyId: company.id },
        _avg: { rating: true },
        _count: { _all: true },
      }),
      // Whether *this viewer* may see contact details — a supplier's own
      // subscription is irrelevant here; what matters is the buyer's unlock.
      getAuthSession(),
    ]);

    const responseMetrics = computeResponseMetrics(inquiries);

    const reviewCount = reviewAggregate._count._all;
    const averageRating = reviewAggregate._avg.rating
      ? Number(reviewAggregate._avg.rating.toFixed(1))
      : null;

    const isVerified =
      company.verification?.status === "APPROVED" || company.status === "VERIFIED";

    const exportMarkets = parseExportMarkets(company.exportMarkets);

    const packageTrack = mapBusinessTrackToBuyerPackageTrack(company.businessTrack);
    let unlocked = false;
    let isOwnCompany = false;
    let canViewCompanyProfiles = false;
    let quota = null;
    if (session?.user?.id) {
      // viewerSellerMembership doesn't depend on the other three results, so
      // it runs alongside them instead of as a separate round trip after.
      const [grant, buyerQuota, buyerProfileAccess, viewerSellerMembership] = await Promise.all([
        prisma.supplierAccessGrant.findUnique({
          where: { userId_companyId: { userId: session.user.id, companyId: company.id } },
          select: { id: true },
        }),
        packageTrack ? getBuyerSupplierQuota(session.user.id, packageTrack) : null,
        canBuyerViewSupplierProfiles(session.user.id, company.businessTrack),
        prisma.companyMember.findFirst({
          where: {
            userId: session.user.id,
            status: "ACTIVE",
            company: {
              subscriptions: {
                some: {
                  status: "ACTIVE",
                  endDate: { gte: new Date() },
                  package: {
                    audience: "SELLER",
                    isActive: true,
                    OR: [
                      { sellerCanViewProfiles: true },
                      { sellerCanAccessSupplierContacts: true },
                    ],
                  },
                },
              },
            },
          },
          select: {
            companyId: true,
            company: {
              select: {
                subscriptions: {
                  where: {
                    status: "ACTIVE",
                    endDate: { gte: new Date() },
                    package: { audience: "SELLER", isActive: true },
                  },
                  select: {
                    package: {
                      select: {
                        sellerCanViewProfiles: true,
                        sellerCanAccessSupplierContacts: true,
                      },
                    },
                  },
                },
              },
            },
          },
        }),
      ]);
      // A grant identifies which supplier the buyer chose, but the package is
      // the live access window. Cancellation/expiry immediately masks the
      // contact again without deleting the historical grant.
      unlocked = !!grant && !!buyerQuota?.hasActiveSubscription;
      const sellerCanAccessContacts = Boolean(
        viewerSellerMembership?.company.subscriptions.some(
          (subscription) => subscription.package.sellerCanAccessSupplierContacts
        )
      );
      if (sellerCanAccessContacts) unlocked = true;
      quota = buyerQuota;

      // The company's own team always sees its real details. Only checked
      // when not already unlocked via a grant, since it's otherwise moot.
      if (!unlocked) {
        const membership = await prisma.companyMember.findFirst({
          where: { userId: session.user.id, companyId: company.id, status: "ACTIVE" },
          select: { userId: true },
        });
        if (membership) unlocked = true;
        if (membership) isOwnCompany = true;
      }

      canViewCompanyProfiles = Boolean(
        buyerProfileAccess ||
          viewerSellerMembership?.company.subscriptions.some(
            (subscription) =>
              subscription.package.sellerCanViewProfiles ||
              subscription.package.sellerCanAccessSupplierContacts
          )
      );
    }

    const isAdmin = Boolean(
      session?.user && isAdminUser(session.user as { id: string; role?: string | null })
    );
    const profileIsPublished =
      company.status === "VERIFIED" ||
      company.subscriptions.some(
        (subscription) =>
          subscription.package.audience === "SELLER" &&
          subscription.package.isActive &&
          subscription.package.companyProfileVisibility
      );
    if (!profileIsPublished && !isOwnCompany && !isAdmin) {
      return NextResponse.json({ error: "Company profile not found." }, { status: 404 });
    }
    if (!isOwnCompany && !isAdmin && !unlocked && !canViewCompanyProfiles) {
      return NextResponse.json(
        {
          error: "Viewing company profiles requires an active package that includes profile access.",
          code: "COMPANY_PROFILE_ACCESS_REQUIRED",
        },
        { status: 403 }
      );
    }

    const profileGenerated = !company.description?.trim();
    const profileDefaults = deriveCompanyProfileDefaults({
      displayName: company.displayName,
      businessTrack: company.businessTrack,
      city: company.city,
      region: company.region,
      countryCode: company.countryCode,
      status: company.status,
      productsCount: company._count.b2bProducts + company._count.localProducts,
    });

    return NextResponse.json({
      success: true,
      company: {
        id: company.id,
        legalName: company.legalName,
        displayName: company.displayName,
        tagline: company.tagline || profileDefaults.tagline,
        description: company.description || profileDefaults.description,
        profileGenerated,
        logoUrl: company.logoUrl || null,
        bannerUrl: company.bannerUrl || null,
        aboutImageUrl: company.aboutImageUrl || null,
        countryCode: company.countryCode,
        region: company.region,
        city: company.city,
        addressLine1: company.addressLine1,
        addressLine2: company.addressLine2,
        phone: unlocked ? company.phone : maskPhone(company.phone),
        email: unlocked ? company.email : maskEmail(company.email),
        website: unlocked ? company.website : maskWebsite(company.website),
        registrationNo: company.registrationNo,
        tinNumber: company.tinNumber,
        status: company.status,
        isVerified,
        isTrustBadge: company.isTrustBadge,
        // The gold/verified badge is only shown when an admin actually granted it.
        trustBadgeLevel: company.isTrustBadge ? company.trustBadgeLevel : null,
        businessTrack: company.businessTrack,
        memberSince: company.createdAt,

        // ── Company-authored storefront content ──
        yearEstablished: company.yearEstablished,
        employeeCount: company.employeeCount || null,
        facilitiesCount: company.facilitiesCount,
        operatingHours: company.operatingHours || null,
        onTimeDeliveryRate: company.onTimeDeliveryRate,
        exportMarkets,
        exportCapabilities: parseLines(company.exportCapabilities),
        companyUpdates: parseCompanyUpdates(company.companyUpdates),
        certifications: parseLabelledEntries(company.certifications),
        whyBuyReasons: parseLines(company.whyBuyReasons),
        shippingTerms: company.shippingTerms || null,
        packagingDetails: company.packagingDetails || null,
        oemCapability: company.oemCapability || null,
        paymentTerms: company.paymentTerms || null,

        // ── Derived from real activity ──
        exportMarketsCount: exportMarkets.length,
        productsCount: company._count.b2bProducts + company._count.localProducts,
        b2bProductsCount: company._count.b2bProducts,
        localProductsCount: company._count.localProducts,
        teamSize: company._count.members,
        responseRate: responseMetrics.responseRate,
        avgResponseHours: responseMetrics.avgResponseHours,
        totalInquiries: responseMetrics.totalInquiries,
        reviewCount,
        averageRating,

        // What the *viewer* is entitled to on this profile.
        viewerAccess: {
          unlocked,
          hasActiveSubscription: !!quota?.hasActiveSubscription,
          isPending: !!quota?.isPending,
          canUnlock:
            !unlocked &&
            !!quota?.hasActiveSubscription &&
            quota.selfServeUnlock &&
            (quota.isUnlimited || quota.remaining > 0),
          /** Quota exists but only the sourcing desk can spend it. */
          deskCurated: !unlocked && !!quota?.hasActiveSubscription && !quota.selfServeUnlock,
          packageName: quota?.packageName ?? null,
          remaining: quota?.isUnlimited ? null : quota?.remaining ?? 0,
          isUnlimited: !!quota?.isUnlimited,
        },
        /** The supplier's own membership — a trust signal, not an access grant. */
        supplierHasActivePackage: company.subscriptions.length > 0,
        verification: company.verification
          ? {
              status: company.verification.status,
              verifiedAt: company.verification.reviewedAt,
            }
          : null,
        // Only approved documents are surfaced, and only as a label + validity —
        // never the file itself, which stays behind the company's control.
        documents: company.documents.map((doc) => ({
          id: doc.id,
          type: doc.type,
          label: formatDocumentType(doc.type),
          status: doc.status,
          issueDate: doc.issueDate,
          expiryDate: doc.expiryDate,
        })),
        reviews: company.reviews,
        b2bProducts: company.b2bProducts,
        localProducts: company.localProducts,
      },
    });
  } catch (error: any) {
    console.error("Error loading company profile:", error);
    return NextResponse.json({ error: "Failed to load company profile." }, { status: 500 });
  }
}
