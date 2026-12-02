/**
 * Makes the seller dashboard show the packages from the restored production
 * backup. The backup's seller packages live in the legacy catalog
 * (service_packages); the dashboard reads the Package Manager catalog
 * (new_pkg_plans). This copies each active SELLER package across unchanged
 * (name, ETB price, 12-month term, post limit), translating:
 *
 * - track -> marketplaces with TRACK_MARKETPLACES (lib/new-pkgcontroller/legacy-access.ts);
 * - yes/no feature switches -> service codes, the reverse of lib/company-access.ts.
 *
 * The default catalog packages are hidden (isActive=false), never deleted.
 * Legacy packages and customers' subscriptions are not modified. Re-running is
 * safe: packages already copied are skipped. Refuses to run unless .env.local
 * points at a database other than .env (production).
 *
 * Usage: npm run db:import:dev-backup-packages
 */
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

const read = (file: string) => {
  const full = path.resolve(process.cwd(), file);
  return fs.existsSync(full) ? dotenv.parse(fs.readFileSync(full)) : {};
};
const shared = read(".env");
const local = read(".env.local");
const hostOf = (value?: string) => {
  try {
    return value ? new URL(value).hostname.replace(/-pooler(?=\.)/, "") : null;
  } catch {
    return null;
  }
};
const devHost = hostOf(local.DATABASE_URL);
if (!devHost || !local.DIRECT_URL) {
  console.error("Refusing: DATABASE_URL and DIRECT_URL must be set in .env.local (the development database).");
  process.exit(1);
}
if ([shared.DATABASE_URL, shared.DIRECT_URL].some(value => hostOf(value) === devHost)) {
  console.error("Refusing: .env.local points at the same database as .env (production).");
  process.exit(1);
}
Object.assign(process.env, shared, local);

type LegacyFlags = {
  sellerCanPostProducts: boolean;
  leadAccess: boolean;
  sellerCanReceiveInquiries: boolean;
  sellerCanMessage: boolean;
  sellerCanRespondDemands: boolean;
  sellerCanViewProfiles: boolean;
  analyticsAccess: boolean;
  prioritySupport: boolean;
  featuredListings: boolean;
  verifiedBadgeEligible: boolean;
  marketplaceVisibility: boolean;
  companyProfileVisibility: boolean;
};

/** Reverse of the service -> switch mapping in lib/company-access.ts. */
export function servicesFromLegacy(p: LegacyFlags) {
  const services = new Set<string>();
  if (p.sellerCanPostProducts) services.add("POST_PRODUCTS");
  if (p.leadAccess || p.sellerCanReceiveInquiries || p.sellerCanMessage) services.add("RECEIVE_INQUIRIES");
  if (p.sellerCanRespondDemands) services.add("RFQ_ACCESS");
  if (p.sellerCanViewProfiles) services.add("BROWSE_MARKETPLACE");
  if (p.analyticsAccess) services.add("ANALYTICS");
  if (p.prioritySupport) services.add("PRIORITY_SUPPORT");
  if (p.featuredListings) services.add("FEATURED_PRODUCTS");
  if (p.verifiedBadgeEligible) services.add("VERIFIED_BADGE");
  if (p.marketplaceVisibility) services.add("MARKETPLACE_VISIBILITY");
  if (p.companyProfileVisibility) services.add("BUSINESS_PROFILE");
  return [...services];
}

async function main() {
  const { default: prisma } = await import("../lib/prisma");
  const { withCatalogLock } = await import("../lib/new-pkgcontroller/locking");
  const { initialPlans } = await import("../lib/new-pkgcontroller/catalog");
  const { planSchema } = await import("../lib/new-pkgcontroller/policy");
  const { TRACK_MARKETPLACES } = await import("../lib/new-pkgcontroller/legacy-access");

  console.log(`Importing backup packages into development database: ${devHost}`);
  const legacy = await prisma.servicePackage.findMany({
    where: { audience: "SELLER", isActive: true },
    orderBy: [{ track: "asc" }, { price: "asc" }],
  });

  const result = await withCatalogLock(async tx => {
    const added: string[] = [];
    const skipped: string[] = [];
    for (const pkg of legacy) {
      const slug = `backup-${pkg.slug}`.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").slice(0, 100);
      if (await tx.newPkgPlan.findUnique({ where: { slug } })) {
        skipped.push(pkg.name);
        continue;
      }
      const services = servicesFromLegacy(pkg);
      const days = pkg.durationDays;
      const data = planSchema.parse({
        slug,
        name: pkg.name.trim(),
        description: pkg.description?.trim().length >= 2 ? pkg.description.trim().slice(0, 1000) : `${pkg.name.trim()} seller package`,
        marketplaces: TRACK_MARKETPLACES[pkg.track as keyof typeof TRACK_MARKETPLACES],
        price: Number(pkg.price),
        currency: pkg.currency === "USD" ? "USD" : "ETB",
        // 365-day legacy terms are the yearly package; other lengths keep their days.
        termMonths: days === 365 ? 12 : days % 30 === 0 ? days / 30 : 0,
        termDays: days === 365 || days % 30 === 0 ? 0 : days,
        maxListings: pkg.maxListings,
        services: services.length ? services : ["BUSINESS_PROFILE"],
        isActive: true,
      });
      await tx.newPkgPlan.create({ data });
      added.push(pkg.name);
    }

    // Hide (never delete) the default catalog so the dashboard shows only the backup's packages.
    const hidden = await tx.newPkgPlan.updateMany({
      where: { slug: { in: initialPlans.map(plan => plan.slug) }, isActive: true },
      data: { isActive: false },
    });
    return { added, skipped, hidden: hidden.count };
  });

  console.log(result.added.length ? `Added ${result.added.length}: ${result.added.join(", ")}` : "No new packages to add.");
  if (result.skipped.length) console.log(`Already imported: ${result.skipped.length}`);
  console.log(`Default packages hidden: ${result.hidden}`);
  console.log(`Active packages now: ${await prisma.newPkgPlan.count({ where: { isActive: true } })}`);
  await prisma.$disconnect();
}

main().catch(error => {
  console.error(String(error).replace(/npg_[A-Za-z0-9]+/g, "***"));
  process.exit(1);
});
