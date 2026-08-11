import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Package, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { AdminCompanyOwnerAssignment } from "@/components/admin-company-owner-assignment";
import { CompanyProfileEditor } from "@/features/company-dashboard/components/company-profile-editor";
import prisma from "@/lib/prisma";
import { requireAdminPage } from "@/lib/require-admin";

export default async function AdminSupplierProfilePage({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  await requireAdminPage();
  const { companyId } = await params;
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    include: { verification: { select: { status: true } } },
  });
  if (!company) notFound();

  return (
    <div className="space-y-6 p-4 md:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link href="/dashboard/suppliers" className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-900">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to suppliers
          </Link>
          <h1 className="mt-2 text-2xl font-black">Manage {company.displayName}</h1>
          <p className="mt-1 text-sm text-slate-500">
            Complete the supplier&apos;s public profile without signing in as the supplier.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild size="sm">
            <Link href={`/dashboard/suppliers/${company.id}/products/new`}>
              <Plus className="mr-1.5 h-4 w-4" /> Post product
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={`/company/${company.id}`} target="_blank">
              <ExternalLink className="mr-1.5 h-4 w-4" /> Public profile
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={`/dashboard/packages?companyId=${company.id}`}>
              <Package className="mr-1.5 h-4 w-4" /> Packages
            </Link>
          </Button>
        </div>
      </div>

      <AdminCompanyOwnerAssignment companyId={company.id} />

      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-slate-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-slate-200">
        <p className="font-extrabold text-slate-900 dark:text-white">Full company-profile setup</p>
        <p className="mt-1 text-xs leading-relaxed">
          The editor below is the same storefront editor available to the company owner. Use its sections for About &amp; Identity, media, company facts, export and logistics, certifications and updates, and contact information.
        </p>
      </div>

      <CompanyProfileEditor
        adminMode
        company={{
          id: company.id,
          legalName: company.legalName,
          displayName: company.displayName,
          registrationNo: company.registrationNo,
          tinNumber: company.tinNumber,
          countryCode: company.countryCode,
          region: company.region,
          city: company.city,
          addressLine1: company.addressLine1,
          addressLine2: company.addressLine2,
          phone: company.phone,
          email: company.email,
          website: company.website,
          tagline: company.tagline,
          description: company.description,
          logoUrl: company.logoUrl,
          bannerUrl: company.bannerUrl,
          aboutImageUrl: company.aboutImageUrl,
          yearEstablished: company.yearEstablished,
          employeeCount: company.employeeCount,
          facilitiesCount: company.facilitiesCount,
          operatingHours: company.operatingHours,
          onTimeDeliveryRate: company.onTimeDeliveryRate,
          exportMarkets: company.exportMarkets,
          exportCapabilities: company.exportCapabilities,
          companyUpdates: company.companyUpdates,
          certifications: company.certifications,
          whyBuyReasons: company.whyBuyReasons,
          shippingTerms: company.shippingTerms,
          packagingDetails: company.packagingDetails,
          oemCapability: company.oemCapability,
          paymentTerms: company.paymentTerms,
          verificationStatus: company.verification?.status ?? "NOT_SUBMITTED",
        }}
      />
    </div>
  );
}
