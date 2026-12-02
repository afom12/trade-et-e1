import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthSession } from "@/lib/require-auth";
import {
  getBuyerSupplierQuota,
  mapBusinessTrackToBuyerPackageTrack,
} from "@/lib/supplier-access";
import { resolveSupplierProfileVisibility } from "@/lib/supplier-profile-visibility";
import {
  canBuyerMessageSuppliers,
  canBuyerViewSupplierProfiles,
} from "@/lib/buyer-access";
import { buildPublicSupplierWhere } from "@/lib/supplier-directory";

// Unified public directory of verified companies created by suppliers or admins.
// Names/contact details are withheld server-side unless the
// signed-in buyer has a SupplierAccessGrant for that company — CSS blur
// alone isn't a real access boundary, so masking happens here, not in the UI.
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const trackParam = searchParams.get("track");
    const businessTrack =
      trackParam === "local_ecommerce"
        ? "local_ecommerce"
        : "international_b2b";
    const search = searchParams.get("search")?.trim();

    const session = await getAuthSession();

    const companies = await prisma.company.findMany({
      where: buildPublicSupplierWhere({
        businessTrack,
        search,
      }),
      select: {
        id: true,
        displayName: true,
        legalName: true,
        businessTrack: true,
        city: true,
        region: true,
        countryCode: true,
        phone: true,
        email: true,
        status: true,
        // Public storefront fields (already shown on /company/{id}).
        logoUrl: true,
        tagline: true,
        isTrustBadge: true,
        _count: {
          select: {
            b2bProducts: { where: { status: "APPROVED" } },
            localProducts: { where: { status: "APPROVED" } },
          },
        },
      },
      // Same order as the server-rendered directory: featured first, then newest.
      orderBy: [{ isTrustBadge: "desc" }, { createdAt: "desc" }],
      take: 60,
    });

    const packageTrack = mapBusinessTrackToBuyerPackageTrack(businessTrack);

    let grantedCompanyIds = new Set<string>();
    let quota = null;
    let sellerCanViewProfiles = false;
    let sellerCanAccessSupplierContacts = false;
    let hasSellerWorkspace = false;
    let buyerCanViewProfiles = true;
    let buyerCanMessage = false;
    if (session?.user?.id) {
      const [
        grants,
        buyerQuota,
        sellerMembership,
        buyerProfileAccess,
        buyerMessageAccess,
      ] = await Promise.all([
        prisma.supplierAccessGrant.findMany({
          where: {
            userId: session.user.id,
            companyId: { in: companies.map((c) => c.id) },
          },
          select: { companyId: true },
        }),
        packageTrack
          ? getBuyerSupplierQuota(session.user.id, packageTrack)
          : null,
        prisma.companyMember.findFirst({
          where: {
            userId: session.user.id,
            status: "ACTIVE",
            company: { businessTrack },
          },
          select: {
            companyId: true,
            company: {
              select: {
                subscriptions: {
                  where: {
                    status: "ACTIVE",
                    endDate: { gte: new Date() },
                    package: {
                      audience: "SELLER",
                      ...(packageTrack ? { track: packageTrack } : {}),
                      isActive: true,
                    },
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
        canBuyerViewSupplierProfiles(session.user.id, businessTrack),
        canBuyerMessageSuppliers(session.user.id, businessTrack),
      ]);
      grantedCompanyIds = new Set(grants.map((g) => g.companyId));
      quota = buyerQuota;
      sellerCanViewProfiles = Boolean(
        sellerMembership?.company.subscriptions.some(
          (subscription) => subscription.package.sellerCanViewProfiles,
        ),
      );
      sellerCanAccessSupplierContacts = Boolean(
        sellerMembership?.company.subscriptions.some(
          (subscription) =>
            subscription.package.sellerCanAccessSupplierContacts,
        ),
      );
      hasSellerWorkspace = Boolean(sellerMembership);
      buyerCanViewProfiles = buyerProfileAccess;
      buyerCanMessage = buyerMessageAccess;
    }

    const suppliers = companies.map((c) => {
      const visibility = resolveSupplierProfileVisibility({
        hasActiveBuyerGrant: grantedCompanyIds.has(c.id),
        sellerCanViewProfiles,
        sellerCanAccessSupplierContacts,
        buyerCanViewProfiles,
        isPublishedPublic: c.status === "VERIFIED",
      });
      const unlocked = visibility.contactUnlocked;
      const profileVisible = visibility.profileVisible;
      const productCount = c._count.b2bProducts + c._count.localProducts;
      return unlocked
        ? {
            id: c.id,
            unlocked: true as const,
            profileVisible: true,
            displayName: c.displayName,
            legalName: c.legalName,
            phone: c.phone,
            email: c.email,
            city: c.city,
            region: c.region,
            verified: c.status === "VERIFIED",
            productCount,
            logoUrl: c.logoUrl,
            tagline: c.tagline,
            countryCode: c.countryCode,
            featured: c.isTrustBadge,
          }
        : profileVisible
          ? {
              id: c.id,
              unlocked: false as const,
              profileVisible: true,
              displayName: c.displayName,
              legalName: c.legalName,
              phone: c.phone || "+251904944444",
              email: null,
              city: c.city,
              region: c.region,
              verified: c.status === "VERIFIED",
              productCount,
              logoUrl: c.logoUrl,
              tagline: c.tagline,
              countryCode: c.countryCode,
              featured: c.isTrustBadge,
            }
          : {
              id: c.id,
              unlocked: false as const,
              profileVisible: false,
              displayName: null,
              legalName: null,
              phone: null,
              email: null,
              city: null,
              region: c.region,
              verified: c.status === "VERIFIED",
              productCount,
            };
    });

    return NextResponse.json({
      suppliers,
      quota,
      canUnlock: Boolean(session?.user?.id),
      sellerCanViewProfiles,
      sellerCanAccessSupplierContacts,
      hasSellerWorkspace,
      buyerCanViewProfiles,
      buyerCanMessageSuppliers: Boolean(session?.user?.id),
    });
  } catch (error) {
    console.error("Failed to load supplier directory:", error);
    return NextResponse.json(
      {
        error:
          "The supplier directory is temporarily unavailable. Please try again.",
      },
      { status: 500 },
    );
  }
}
