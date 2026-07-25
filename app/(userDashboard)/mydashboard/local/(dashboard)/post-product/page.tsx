import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { resolveActiveCompanyId } from "@/lib/resolve-active-company";
import prisma from "@/lib/prisma";
import { PostProductWizard } from "../../../international-b2b/(dashboard)/post-product/post-product-wizard";

type PageProps = { searchParams?: Promise<{ companyId?: string }> };

export default async function LocalPostProductPage({ searchParams }: PageProps) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/sign-in");

  const params = await searchParams;
  const companyId = await resolveActiveCompanyId(session.user.id, "local_ecommerce", params?.companyId);

  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { displayName: true, phone: true, email: true },
  });

  return (
    <PostProductWizard
      kind="local"
      companyId={companyId}
      companyName={company?.displayName ?? ""}
      defaultPhone={company?.phone ?? ""}
      defaultEmail={company?.email ?? ""}
    />
  );
}
