import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { resolveActiveCompanyId } from "@/lib/resolve-active-company";
import { PackageManagerPackagesPanel } from "@/features/company-dashboard/components/package-manager-packages-panel";
import { marketplaces, type Marketplace } from "@/lib/new-pkgcontroller/policy";
import { safeReturnTo } from "@/lib/seller-return-to";
import { parseRenewPlanId } from "@/lib/seller-package-renewal";

type PageProps = {
  searchParams?: Promise<{ companyId?: string; tab?: string; marketplace?: string; returnTo?: string; renew?: string }>;
};

/** Seller packages come from the admin Package Manager catalog (new pkgcontroller). */
export default async function SellerPackagesPage({ searchParams }: PageProps) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/sign-in");

  const params = await searchParams;
  const companyId = await resolveActiveCompanyId(session.user.id, undefined, params?.companyId);

  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { countryCode: true },
  });
  // The feature that sent the seller here, and the marketplace it needs.
  const returnTo = safeReturnTo(params?.returnTo);
  const marketplace = (marketplaces as readonly string[]).includes(params?.marketplace ?? "")
    ? (params!.marketplace as Marketplace)
    : null;

  return (
    <div className="p-5 md:p-8">
      <PackageManagerPackagesPanel
        companyId={companyId}
        countryCode={company?.countryCode}
        returnTo={returnTo}
        initialMarketplace={marketplace}
        renewPlanId={parseRenewPlanId(params?.renew)}
      />
    </div>
  );
}
