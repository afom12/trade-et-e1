import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { resolveActiveCompanyId } from "@/lib/resolve-active-company";
import { LeadsInboxPanel } from "@/features/company-dashboard/components/leads-inbox-panel";

type PageProps = { searchParams?: Promise<{ companyId?: string }> };

export default async function InternationalB2BLeadsInboxPage({ searchParams }: PageProps) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/sign-in");

  const params = await searchParams;
  const companyId = await resolveActiveCompanyId(session.user.id, "international_b2b", params?.companyId);

  return (
    <div className="p-5 md:p-8">
      <LeadsInboxPanel
        companyId={companyId}
        packagesHref={`/mydashboard/international-b2b/packages?companyId=${companyId}`}
      />
    </div>
  );
}
