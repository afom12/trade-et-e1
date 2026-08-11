import { notFound } from "next/navigation";

import { PostProductWizard } from "@/features/company-dashboard/components/post-product-wizard";
import prisma from "@/lib/prisma";
import { requireAdminPage } from "@/lib/require-admin";

export default async function AdminSupplierNewProductPage({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  await requireAdminPage();
  const { companyId } = await params;
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: {
      id: true,
      displayName: true,
      businessTrack: true,
      phone: true,
      email: true,
    },
  });
  if (!company) notFound();

  return (
    <PostProductWizard
      kind={company.businessTrack === "local_ecommerce" ? "local" : "b2b"}
      companyId={company.id}
      companyName={company.displayName}
      defaultPhone={company.phone ?? ""}
      defaultEmail={company.email ?? ""}
      returnTo={`/dashboard/suppliers/${company.id}`}
    />
  );
}
