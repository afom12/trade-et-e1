import prisma from "@/lib/prisma";
import { listCompanyTrackPackages } from "@/lib/company-access";
import { TRACK_MARKETPLACES } from "@/lib/new-pkgcontroller/legacy-access";
import { getMarketplacePostingAccess } from "@/lib/marketplace-posting-access";
import {
  EXPIRED_PACKAGES_SHOWN,
  buildMarketplaceOverviews,
  type PackageRow,
  type SellerMarketplaceOverview,
  type SellerTrack,
} from "@/lib/seller-package-display";

const TRACKS: SellerTrack[] = ["INTERNATIONAL_B2B", "LOCAL_B2B"];

async function listExpiredTrackPackages(companyId: string, track: SellerTrack, now: Date): Promise<PackageRow[]> {
  const ended = [{ status: "EXPIRED" as const }, { status: "ACTIVE" as const, endDate: { lte: now } }];
  const [legacy, newPkg] = await Promise.all([
    prisma.userSubscription.findMany({
      where: { companyId, OR: ended, package: { track, audience: "SELLER" } },
      select: { id: true, endDate: true, package: { select: { name: true, maxListings: true } } },
      orderBy: { endDate: "desc" },
      take: EXPIRED_PACKAGES_SHOWN,
    }),
    prisma.newPkgSubscription.findMany({
      where: { companyId, OR: ended, marketplaces: { hasSome: TRACK_MARKETPLACES[track] } },
      select: { id: true, planName: true, endDate: true, maxListings: true, marketplaces: true },
      orderBy: { endDate: "desc" },
      // Several marketplaces share a track, so keep enough for each of them.
      take: EXPIRED_PACKAGES_SHOWN * TRACK_MARKETPLACES[track].length,
    }),
  ]);
  return [
    // Legacy seller packages cover their own track's marketplace only.
    ...legacy.map((s) => ({ id: s.id, name: s.package.name, status: "EXPIRED" as const, maxListings: s.package.maxListings ?? 50, endsAt: s.endDate, marketplaces: [track] })),
    ...newPkg.map((s) => ({ id: s.id, name: s.planName, status: "EXPIRED" as const, maxListings: s.maxListings, endsAt: s.endDate, marketplaces: s.marketplaces })),
  ];
}

/** Live and recently expired packages of one track, for the per-marketplace package lists. */
async function loadTrackPackages(companyId: string, track: SellerTrack, now: Date): Promise<PackageRow[]> {
  const [live, expired] = await Promise.all([
    listCompanyTrackPackages(companyId, track),
    listExpiredTrackPackages(companyId, track, now),
  ]);
  return [
    ...live.map((pkg) => ({ id: pkg.id, name: pkg.name, status: pkg.status, maxListings: pkg.maxListings, endsAt: pkg.expiresAt, marketplaces: pkg.marketplaces })),
    ...expired,
  ];
}

/**
 * Posting access and packages for every Post Product marketplace. Each
 * marketplace's post limit is its own (same rule the create APIs enforce).
 */
export async function getSellerPackageOverview(companyId: string, now = new Date()): Promise<SellerMarketplaceOverview[]> {
  const [[international, local], access] = await Promise.all([
    Promise.all(TRACKS.map((track) => loadTrackPackages(companyId, track, now))),
    getMarketplacePostingAccess(companyId, now),
  ]);
  // A package covering both tracks appears in both lists; keep it once.
  const rows = [...new Map([...international, ...local].map((row) => [row.id, row])).values()];
  return buildMarketplaceOverviews(rows, access, now);
}
