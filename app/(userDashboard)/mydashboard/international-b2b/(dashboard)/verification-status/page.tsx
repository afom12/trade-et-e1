import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { CompanyVerificationTracker } from "@/components/company-verification-tracker";

type PageProps = {
  searchParams?: Promise<{
    companyId?: string;
  }>;
};

export default async function B2BVerificationStatusPage({ searchParams }: PageProps) {
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });

  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  const params = await searchParams;
  const companyId = params?.companyId;

  const membership = companyId
    ? await prisma.companyMember.findFirst({
        where: {
          userId: session.user.id,
          companyId,
          status: "ACTIVE",
          company: { businessTrack: "international_b2b" },
        },
        select: { companyId: true },
      })
    : await prisma.companyMember.findFirst({
        where: {
          userId: session.user.id,
          status: "ACTIVE",
          company: { businessTrack: "international_b2b" },
        },
        select: { companyId: true },
      });

  if (!membership) {
    redirect("/mydashboard");
  }

  const company = await prisma.company.findUnique({
    where: { id: membership.companyId },
    select: {
      displayName: true,
      legalName: true,
      verification: {
        select: {
          status: true,
          submittedAt: true,
          reviewedAt: true,
          rejectionReason: true,
          decisions: {
            orderBy: { decidedAt: "desc" },
            take: 10,
            select: {
              id: true,
              decisionType: true,
              reason: true,
              decidedAt: true,
            },
          },
        },
      },
      documents: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          type: true,
          originalFileName: true,
          mimeType: true,
          status: true,
          issueDate: true,
          expiryDate: true,
          createdAt: true,
          checks: {
            orderBy: { createdAt: "desc" },
            take: 5,
            select: {
              id: true,
              checkName: true,
              result: true,
              score: true,
              details: true,
              createdAt: true,
            },
          },
        },
      },
    },
  });

  if (!company) {
    redirect("/mydashboard");
  }

  const verificationStatus = company.verification?.status ?? "NOT_SUBMITTED";

  return (
    <>
      <header className="border-b border-[#eef1f5] px-5 py-5 dark:border-white/10 md:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#6b7280] dark:text-slate-400">
          Verification Status
        </p>
        <h1 className="mt-1 text-2xl font-bold">
          {company.displayName || company.legalName}
        </h1>
      </header>

      <div className="p-5 md:p-8">
        <CompanyVerificationTracker
          companyName={company.displayName || company.legalName}
          verification={
            company.verification
              ? {
                  status: verificationStatus as "NOT_SUBMITTED" | "IN_REVIEW" | "APPROVED" | "REJECTED" | "ESCALATED",
                  submittedAt: company.verification.submittedAt,
                  reviewedAt: company.verification.reviewedAt,
                  rejectionReason: company.verification.rejectionReason,
                  decisions: company.verification.decisions.map((d) => ({
                    ...d,
                    decisionType: d.decisionType as "AUTO_APPROVED" | "MANUAL_APPROVED" | "MANUAL_REJECTED" | "MANUAL_ESCALATED",
                  })),
                }
              : null
          }
          documents={company.documents.map((doc) => ({
            ...doc,
            checks: doc.checks.map((check) => ({
              ...check,
              score: check.score ? check.score.toString() : null,
            })),
          }))}
        />
      </div>
    </>
  );
}
