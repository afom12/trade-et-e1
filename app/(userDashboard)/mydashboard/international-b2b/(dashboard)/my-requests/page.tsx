import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { resolveActiveCompanyId } from "@/lib/resolve-active-company";
import { MyRequestsPanel } from "@/features/company-dashboard/components/my-requests-panel";
import { WorkspaceTrackTabs } from "@/features/company-dashboard/components/workspace-track-tabs";

type PageProps = { searchParams?: Promise<{ companyId?: string; tab?: string }> };

export default async function InternationalB2BMyRequestsPage({ searchParams }: PageProps) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/sign-in");

  const params = await searchParams;
  const companyId = await resolveActiveCompanyId(session.user.id, "international_b2b", params?.companyId);

  const defaultTab = params?.tab === "local" ? "local" : "international";

  return (
    <div className="p-5 md:p-8">
      <WorkspaceTrackTabs
        defaultTab={defaultTab}
        internationalContent={<MyRequestsPanel companyId={companyId} />}
        localContent={<MyRequestsPanel companyId={companyId} />}
      />
    </div>
  );
}
