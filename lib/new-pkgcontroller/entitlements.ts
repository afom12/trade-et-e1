import prisma from "@/lib/prisma";
import { effectiveStatus, type Marketplace, type ServiceCode } from "./policy";

export interface CompanyEntitlements {
  companyId: string;
  hasActiveAccess: boolean;
  marketplaces: Marketplace[];
  services: ServiceCode[];
  servicesByMarketplace: Partial<Record<Marketplace, ServiceCode[]>>;
  maxListings: number;
  listingAllowances: {
    subscriptionId: string;
    marketplaces: Marketplace[];
    maxListings: number;
    planName: string;
  }[];
  activeSubscriptionIds: string[];
}

/**
 * Entitlement Service:
 * Resolves effective commercial entitlements from all currently active subscriptions
 * for a company. Separates raw subscription records from feature gating.
 */
export async function resolveCompanyEntitlements(
  companyId: string,
  now = new Date()
): Promise<CompanyEntitlements> {
  const subscriptions = await prisma.newPkgSubscription.findMany({
    where: {
      companyId,
      status: "ACTIVE",
      startDate: { lte: now },
      OR: [{ endDate: null }, { endDate: { gt: now } }],
    },
    orderBy: { approvedAt: "desc" },
  });

  const active = subscriptions.filter(s => effectiveStatus(s, now) === "ACTIVE");

  const marketplacesSet = new Set<Marketplace>();
  const servicesSet = new Set<ServiceCode>();
  const servicesByMarketplace: Partial<Record<Marketplace, Set<ServiceCode>>> = {};

  for (const sub of active) {
    const subMarkets = sub.marketplaces as Marketplace[];
    const subServices = sub.services as ServiceCode[];

    for (const m of subMarkets) {
      marketplacesSet.add(m);
      if (!servicesByMarketplace[m]) {
        servicesByMarketplace[m] = new Set<ServiceCode>();
      }
      for (const s of subServices) {
        servicesByMarketplace[m]!.add(s);
      }
    }

    for (const s of subServices) {
      servicesSet.add(s);
    }
  }

  const listingAllowances = active.map(s => ({
    subscriptionId: s.id,
    marketplaces: s.marketplaces as Marketplace[],
    maxListings: s.maxListings,
    planName: s.planName,
  }));

  const maxListings = active.reduce((sum, s) => sum + Math.max(0, s.maxListings), 0);

  const serializedMarketplaceServices: Partial<Record<Marketplace, ServiceCode[]>> = {};
  for (const [m, set] of Object.entries(servicesByMarketplace)) {
    if (set) serializedMarketplaceServices[m as Marketplace] = Array.from(set);
  }

  return {
    companyId,
    hasActiveAccess: active.length > 0,
    marketplaces: Array.from(marketplacesSet),
    services: Array.from(servicesSet),
    servicesByMarketplace: serializedMarketplaceServices,
    maxListings,
    listingAllowances,
    activeSubscriptionIds: active.map(s => s.id),
  };
}

/**
 * Authoritative feature check for a specific marketplace and service.
 */
export async function isCompanyEntitledToService(
  companyId: string,
  marketplace: Marketplace,
  service: ServiceCode,
  now = new Date()
): Promise<boolean> {
  const entitlements = await resolveCompanyEntitlements(companyId, now);
  const marketServices = entitlements.servicesByMarketplace[marketplace];
  return Boolean(marketServices && marketServices.includes(service));
}
