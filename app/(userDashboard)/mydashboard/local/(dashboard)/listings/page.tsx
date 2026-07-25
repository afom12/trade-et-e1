import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { resolveActiveCompanyId } from "@/lib/resolve-active-company";
import { ListingsPanel } from "@/features/company-dashboard/components/listings-panel";

type PageProps = { searchParams?: Promise<{ companyId?: string }> };

export default async function LocalB2BListingsPage({ searchParams }: PageProps) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/sign-in");

  const params = await searchParams;
  const companyId = await resolveActiveCompanyId(session.user.id, "local_ecommerce", params?.companyId);

  return (
    <div className="p-5 md:p-8">
      <ListingsPanel companyId={companyId} kind="local" />
    </div>
  );
}
