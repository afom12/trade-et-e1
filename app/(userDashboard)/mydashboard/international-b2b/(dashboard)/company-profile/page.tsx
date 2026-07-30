import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { CompanyProfileWorkspaceSection } from "@/features/company-dashboard/components/company-profile-workspace";
import { loadCompanyProfileWorkspace } from "@/features/company-dashboard/server/load-company-profile";

type PageProps = {
  searchParams?: Promise<{
    companyId?: string;
  }>;
};

export default async function B2BCompanyProfilePage({ searchParams }: PageProps) {
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });

  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  const params = await searchParams;

  const workspace = await loadCompanyProfileWorkspace({
    userId: session.user.id,
    businessTrack: "international_b2b",
    companyId: params?.companyId,
  });

  if (!workspace) {
    redirect("/mydashboard");
  }

  return <CompanyProfileWorkspaceSection company={workspace.company} />;
}
