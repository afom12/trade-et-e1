import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { resolveActiveCompanyId } from "@/lib/resolve-active-company";
import { marketplaces, type Marketplace } from "@/lib/new-pkgcontroller/policy";
import { ListingsPanel } from "@/features/company-dashboard/components/listings-panel";
import { ListingsMarketplaceFilter } from "@/features/company-dashboard/components/listings-marketplace-filter";
import { isEthiopiaCountry } from "@/lib/seller-country-markets";
import { pickListingsMarketplace } from "@/lib/listings-default-marketplace";

type PageProps = { searchParams?: Promise<{ companyId?: string; tab?: string; marketplace?: string }> };

export default async function SellerListingsPage({ searchParams }: PageProps) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/sign-in");

  const params = await searchParams;
  const companyId = await resolveActiveCompanyId(session.user.id, undefined, params?.companyId);

  // Africa and Global posts are B2bProduct rows tagged with their marketplace;
  // each tab lists that marketplace's posts and its own post allowance.
  const now = new Date();
  const [company, livePackages, internationalCount, africaCount, globalCount, localGroups] = await Promise.all([
    prisma.company.findUnique({
      where: { id: companyId },
      select: { countryCode: true },
    }),
    prisma.newPkgSubscription.findMany({
      where: {
        companyId,
        status: "ACTIVE",
        marketplaces: { hasSome: ["AFRICA_B2B", "GLOBAL_MARKET"] },
        startDate: { lte: now },
        OR: [{ endDate: null }, { endDate: { gt: now } }],
      },
      select: { marketplaces: true },
    }),
    // Products per marketplace, so Listings opens where the seller's products are.
    // Posts saved before posts recorded a marketplace count as International B2B.
    prisma.b2bProduct.count({
      where: { companyId, OR: [{ marketplaces: { has: "INTERNATIONAL_B2B" } }, { marketplaces: { isEmpty: true } }] },
    }),
    prisma.b2bProduct.count({ where: { companyId, marketplaces: { has: "AFRICA_B2B" } } }),
    prisma.b2bProduct.count({ where: { companyId, marketplaces: { has: "GLOBAL_MARKET" } } }),
    prisma.localProduct.groupBy({ by: ["track"], where: { companyId }, _count: true }),
  ]);

  const isEth = isEthiopiaCountry(company?.countryCode);
  const allowedMarketplaces: Marketplace[] = isEth
    ? ["LOCAL_B2B", "LOCAL_SHOP", "INTERNATIONAL_B2B", "AFRICA_B2B", "GLOBAL_MARKET"]
    : ["INTERNATIONAL_B2B", "AFRICA_B2B", "GLOBAL_MARKET"];

  const hasAfricaPackage = livePackages.some((pkg) => pkg.marketplaces.includes("AFRICA_B2B"));
  const hasGlobalPackage = livePackages.some((pkg) => pkg.marketplaces.includes("GLOBAL_MARKET"));
  const localCount = (track: string) => localGroups.find((group) => group.track === track)?._count ?? 0;
  const productCounts: Partial<Record<Marketplace, number>> = Object.fromEntries(
    Object.entries({
      INTERNATIONAL_B2B: internationalCount,
      AFRICA_B2B: africaCount,
      GLOBAL_MARKET: globalCount,
      LOCAL_B2B: localCount("B2B_WHOLESALE"),
      LOCAL_SHOP: localCount("B2C_RETAIL"),
    }).filter(([marketplace]) => (allowedMarketplaces as readonly string[]).includes(marketplace)),
  );

  // `?marketplace=` opens that tab. Otherwise the usual tab (`?tab=` is the
  // legacy track link) when it has products, else where the products are.
  const fallbackMarketplace: Marketplace = isEth ? "LOCAL_B2B" : "INTERNATIONAL_B2B";
  const defaultMarketplace = pickListingsMarketplace({
    explicit: params?.marketplace,
    preferred: fallbackMarketplace,
    allowed: allowedMarketplaces,
    counts: productCounts,
  });

  return (
    <div className="px-3 py-4 sm:p-5 md:p-8">
      <ListingsMarketplaceFilter
        companyId={companyId}
        defaultMarketplace={defaultMarketplace}
        allowedMarketplaces={allowedMarketplaces}
        productCounts={productCounts}
        content={{
          INTERNATIONAL_B2B: <ListingsPanel companyId={companyId} kind="b2b" />,
          LOCAL_B2B: <ListingsPanel companyId={companyId} kind="local" />,
          LOCAL_SHOP: <ListingsPanel companyId={companyId} kind="local" marketplace="LOCAL_SHOP" />,
          // Africa has the free trial, so trial posts must be listed without a package.
          ...({
            AFRICA_B2B: (
              <div className="space-y-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {hasAfricaPackage
                    ? "Posts you made for Africa Regional. They use your Africa Regional packages' post limit."
                    : "Posts you made for Africa Regional."}
                </p>
                <ListingsPanel companyId={companyId} kind="b2b" marketplace="AFRICA_B2B" />
              </div>
            ),
          }),
          ...((hasGlobalPackage || globalCount > 0) && {
            GLOBAL_MARKET: (
              <div className="space-y-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Posts you made for Global Market. They use your Global Market packages&apos; post limit.
                </p>
                <ListingsPanel companyId={companyId} kind="b2b" marketplace="GLOBAL_MARKET" />
              </div>
            ),
          }),
        }}
      />
    </div>
  );
}
