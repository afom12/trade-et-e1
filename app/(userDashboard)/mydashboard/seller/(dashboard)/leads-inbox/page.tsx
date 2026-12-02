import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { resolveActiveCompanyId } from "@/lib/resolve-active-company";
import { LeadsInboxPanel } from "@/features/company-dashboard/components/leads-inbox-panel";
import { WorkspaceTrackTabs } from "@/features/company-dashboard/components/workspace-track-tabs";
import { packagesHrefFrom } from "@/lib/seller-return-to";

type PageProps = { searchParams?: Promise<{ companyId?: string; tab?: string }> };

export default async function SellerLeadsInboxPage({ searchParams }: PageProps) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/sign-in");

  const params = await searchParams;
  const companyId = await resolveActiveCompanyId(session.user.id, undefined, params?.companyId);

  const defaultTab = params?.tab === "local" ? "local" : "international";

  return (
    <div className="p-3.5 sm:p-5 md:p-8">
      <WorkspaceTrackTabs
        defaultTab={defaultTab}
        internationalContent={
          <LeadsInboxPanel
            companyId={companyId}
            kind="b2b"
            packagesHref={packagesHrefFrom(companyId, `/mydashboard/seller/leads-inbox?tab=international&companyId=${companyId}`, { tab: "international" })}
          />
        }
        localContent={
          <LeadsInboxPanel
            companyId={companyId}
            kind="local"
            packagesHref={packagesHrefFrom(companyId, `/mydashboard/seller/leads-inbox?tab=local&companyId=${companyId}`, { tab: "local" })}
          />
        }
      />
    </div>
  );
}
