import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { resolveActiveCompanyId } from "@/lib/resolve-active-company";
import prisma from "@/lib/prisma";
import { PostProductWizard } from "@/features/company-dashboard/components/post-product-wizard";
import { getCompanyAccessLevel } from "@/lib/company-access";
import { SubscriptionFeatureGate } from "@/features/company-dashboard/components/subscription-feature-gate";
import { WorkspaceTrackTabs } from "@/features/company-dashboard/components/workspace-track-tabs";

type PageProps = { searchParams?: Promise<{ companyId?: string; tab?: string }> };

export default async function PostProductPage({ searchParams }: PageProps) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/sign-in");

  const params = await searchParams;
  const companyId = await resolveActiveCompanyId(session.user.id, undefined, params?.companyId);

  const [intlAccess, localAccess, company] = await Promise.all([
    getCompanyAccessLevel(companyId, "INTERNATIONAL_B2B"),
    getCompanyAccessLevel(companyId, "LOCAL_B2B"),
    prisma.company.findUnique({
      where: { id: companyId },
      select: { displayName: true, phone: true, email: true },
    }),
  ]);

  const defaultTab = params?.tab === "local" ? "local" : "international";

  // ── International B2B content ──
  const internationalContent = !intlAccess.canPostProducts ? (
    <SubscriptionFeatureGate
      title="Unlock International B2B Product Posting"
      description="Choose an International B2B seller package to create global export listings."
      packagesHref={`/mydashboard/seller/packages?tab=international&companyId=${companyId}`}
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

  // ── Local B2B content ──
  const localContent = !localAccess.canPostProducts ? (
    <SubscriptionFeatureGate
      title="Unlock Local B2B Product Posting"
      description="Choose a Local B2B seller package to post listings on the domestic wholesale marketplace."
      packagesHref={`/mydashboard/seller/packages?tab=local&companyId=${companyId}`}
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
