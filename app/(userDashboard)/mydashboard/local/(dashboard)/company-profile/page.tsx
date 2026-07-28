import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { CompanyProfileView } from "@/components/company-profile-view";
import { CompanyProfileEditor } from "@/features/company-dashboard/components/company-profile-editor";

type PageProps = {
  searchParams?: Promise<{
    companyId?: string;
  }>;
};

export default async function LocalCompanyProfilePage({ searchParams }: PageProps) {
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });

  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  const params = await searchParams;
  const companyId = params?.companyId;

  // Find the company the user has access to
  const membership = companyId
    ? await prisma.companyMember.findFirst({
        where: {
          userId: session.user.id,
          companyId,
          status: "ACTIVE",
          company: { businessTrack: "local_ecommerce" },
        },
        select: { companyId: true },
      })
    : await prisma.companyMember.findFirst({
        where: {
          userId: session.user.id,
          status: "ACTIVE",
          company: { businessTrack: "local_ecommerce" },
        },
        select: { companyId: true },
      });

  if (!membership) {
    redirect("/mydashboard");
  }

  const company = await prisma.company.findUnique({
    where: { id: membership.companyId },
    select: {
      id: true,
      legalName: true,
      displayName: true,
      businessTrack: true,
      registrationNo: true,
      tinNumber: true,
      countryCode: true,
      region: true,
      city: true,
      addressLine1: true,
      addressLine2: true,
      phone: true,
      email: true,
      website: true,
      status: true,
      isTrustBadge: true,
      trustBadgeLevel: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: {
          members: true,
          documents: true,
        },
      },
      verification: {
        select: {
          status: true,
        },
      },
      documents: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          type: true,
          fileUrl: true,
          originalFileName: true,
          mimeType: true,
          status: true,
          issueDate: true,
          expiryDate: true,
          createdAt: true,
          uploadedBy: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      },
    },
  });

  if (!company) {
    redirect("/mydashboard");
  }

  return (
    <>
      <header className="border-b border-[#eef1f5] px-5 py-5 dark:border-white/10 md:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#6b7280] dark:text-slate-400">
          Company Profile
        </p>
        <h1 className="mt-1 text-2xl font-bold">{company.displayName}</h1>
      </header>

      <div className="space-y-5 p-5 md:p-8">
        <CompanyProfileEditor
          company={{
            id: company.id,
            legalName: company.legalName,
            displayName: company.displayName,
            registrationNo: company.registrationNo,
            tinNumber: company.tinNumber,
            region: company.region,
            city: company.city,
            addressLine1: company.addressLine1,
            addressLine2: company.addressLine2,
            phone: company.phone,
            email: company.email,
            website: company.website,
            verificationStatus: company.verification?.status ?? "NOT_SUBMITTED",
          }}
        />

        <CompanyProfileView
          company={{
            id: company.id,
            legalName: company.legalName,
            displayName: company.displayName,
            businessTrack: company.businessTrack,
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
            status: company.status,
            isTrustBadge: company.isTrustBadge,
            trustBadgeLevel: company.trustBadgeLevel,
            createdAt: company.createdAt,
            updatedAt: company.updatedAt,
            membersCount: company._count.members,
            documentsCount: company._count.documents,
            verificationStatus: company.verification?.status ?? "NOT_SUBMITTED",
          }}
          documents={company.documents}
        />
      </div>
    </>
  );
}
