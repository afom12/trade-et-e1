import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { resolveActiveCompanyId } from "@/lib/resolve-active-company";
import { LeadsInboxPanel } from "@/features/company-dashboard/components/leads-inbox-panel";
import { WorkspaceTrackTabs } from "@/features/company-dashboard/components/workspace-track-tabs";

type PageProps = { searchParams?: Promise<{ companyId?: string; tab?: string }> };

export default async function InternationalB2BLeadsInboxPage({ searchParams }: PageProps) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/sign-in");

  const params = await searchParams;
  const companyId = await resolveActiveCompanyId(session.user.id, "international_b2b", params?.companyId);

  const defaultTab = params?.tab === "local" ? "local" : "international";

  return (
    <div className="p-5 md:p-8">
      <WorkspaceTrackTabs
        defaultTab={defaultTab}
        internationalContent={
          <LeadsInboxPanel
            companyId={companyId}
            kind="b2b"
            packagesHref={`/mydashboard/international-b2b/packages?tab=international&companyId=${companyId}`}
          />
        }
        localContent={
          <LeadsInboxPanel
            companyId={companyId}
            kind="local"
            packagesHref={`/mydashboard/international-b2b/packages?tab=local&companyId=${companyId}`}
          />
        }
      />
    </div>
  );
}
