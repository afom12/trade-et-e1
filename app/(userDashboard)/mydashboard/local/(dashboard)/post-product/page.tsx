import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { resolveActiveCompanyId } from "@/lib/resolve-active-company";
import prisma from "@/lib/prisma";
import { PostProductWizard } from "../../../international-b2b/(dashboard)/post-product/post-product-wizard";
import { getCompanyAccessLevel } from "@/lib/company-access";
import { SubscriptionFeatureGate } from "@/features/company-dashboard/components/subscription-feature-gate";
import { WorkspaceTrackTabs } from "@/features/company-dashboard/components/workspace-track-tabs";

type PageProps = { searchParams?: Promise<{ companyId?: string; tab?: string }> };

export default async function LocalPostProductPage({ searchParams }: PageProps) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/sign-in");

  const params = await searchParams;
  const companyId = await resolveActiveCompanyId(session.user.id, "local_ecommerce", params?.companyId);

  const [intlAccess, localAccess, company] = await Promise.all([
    getCompanyAccessLevel(companyId, "INTERNATIONAL_B2B"),
    getCompanyAccessLevel(companyId, "LOCAL_B2B"),
    prisma.company.findUnique({
      where: { id: companyId },
      select: { displayName: true, phone: true, email: true },
    }),
  ]);

  const defaultTab = params?.tab === "international" ? "international" : "local";

  const internationalContent = !intlAccess.canPostProducts ? (
    <SubscriptionFeatureGate
      title="Unlock International B2B Product Posting"
      description="Choose an International B2B seller package to create global export listings."
      packagesHref={`/mydashboard/local/packages?tab=international&companyId=${companyId}`}
    />
  ) : (
    <PostProductWizard
      kind="b2b"
      companyId={companyId}
      companyName={company?.displayName ?? ""}
      defaultPhone={company?.phone ?? ""}
      defaultEmail={company?.email ?? ""}
    />
  );

  const localContent = !localAccess.canPostProducts ? (
    <SubscriptionFeatureGate
      title="Unlock product posting"
      description="Choose a seller package with Post products to create local B2B listings."
      packagesHref={`/mydashboard/local/packages?tab=local&companyId=${companyId}`}
    />
  ) : (
    <PostProductWizard
      kind="local"
      companyId={companyId}
      companyName={company?.displayName ?? ""}
      defaultPhone={company?.phone ?? ""}
      defaultEmail={company?.email ?? ""}
    />
  );

  return (
    <div className="p-5 md:p-8">
      <WorkspaceTrackTabs
        defaultTab={defaultTab}
        internationalContent={internationalContent}
        localContent={localContent}
      />
    </div>
  );
}
