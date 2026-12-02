import { type Marketplace, type ServiceCode } from "./policy";
import { resolveCompanyEntitlements } from "./entitlements";

/** Server-side gate: use at the protected operation, never trust client feature flags. */
export async function getNewPkgAccess(companyId: string, marketplace: Marketplace, now = new Date()) {
  const entitlements = await resolveCompanyEntitlements(companyId, now);
  const marketServices = (entitlements.servicesByMarketplace[marketplace] ?? []) as ServiceCode[];
  const marketAllowances = entitlements.listingAllowances.filter(a => a.marketplaces.includes(marketplace));

  return {
    marketplace,
    hasActiveSubscription: marketServices.length > 0 || marketAllowances.length > 0,
    subscriptionIds: marketAllowances.map(a => a.subscriptionId),
    services: marketServices,
    listingAllowances: marketAllowances.map(a => ({
      subscriptionId: a.subscriptionId,
      marketplaces: a.marketplaces,
      maxListings: a.maxListings,
    })),
    // Paid packages stack, so their allowances add up.
    maxListings: marketAllowances.reduce((sum, a) => sum + Math.max(0, a.maxListings), 0),
  };
}

export async function requireNewPkgFeature(companyId: string, marketplace: Marketplace, service: ServiceCode) {
  const access = await getNewPkgAccess(companyId, marketplace);
  if (!access.services.includes(service)) throw new NewPkgAccessError("An approved active package with this service is required.");
  return access;
}

export class NewPkgAccessError extends Error {}
