import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2, CheckCircle2, FileText, ShieldCheck, Users } from "lucide-react";
import type { ReactNode } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Breadcrumbs } from "@/components/breadcrumbs";
import prisma from "@/lib/prisma";
import { VerificationStatusActions } from "../_components/verification-status-actions";
import { SellerLockActions } from "../_components/seller-lock-actions";
import { DocumentVerificationCheckModal } from "../_components/document-verification-check-modal";

type CompanyVerificationDetailsPageProps = {
  params: Promise<{
    companyId: string;
  }>;
};

export default async function CompanyVerificationDetailsPage({ params }: CompanyVerificationDetailsPageProps) {
  const { companyId } = await params;

  const company = await prisma.company.findUnique({
    where: { id: companyId },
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
      suspendedAt: true,
      suspensionReason: true,
      isTrustBadge: true,
      trustBadgeLevel: true,
      createdAt: true,
      updatedAt: true,
      verification: {
        select: {
          id: true,
          status: true,
          overallConfidence: true,
          riskScore: true,
          submittedAt: true,
          reviewedAt: true,
          rejectionReason: true,
          reviewedBy: {
            select: {
              name: true,
              email: true,
            },
          },
          decisions: {
            orderBy: {
              decidedAt: "desc",
            },
            take: 10,
            select: {
              id: true,
              decisionType: true,
              reason: true,
              decidedAt: true,
              decidedBy: {
                select: {
                  name: true,
                  email: true,
                },
              },
            },
          },
        },
      },
      members: {
        orderBy: { invitedAt: "asc" },
        select: {
          role: true,
          status: true,
          invitedAt: true,
          joinedAt: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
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
          checks: {
            orderBy: {
              createdAt: "desc",
            },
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
    notFound();
  }

  const verificationStatus = company.verification?.status ?? "NOT_SUBMITTED";

  return (
    <>
      <header className="border-b border-slate-300/70 bg-gradient-to-r from-white via-slate-50 to-white px-4 py-5 dark:border-white/10 dark:from-[#0f172a] dark:via-[#0e1a32] dark:to-[#0f172a] md:px-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <Breadcrumbs
              items={[
                { label: "Admin Dashboard", href: "/dashboard" },
                { label: "Company Verifications", href: "/dashboard/company-verifications" },
                { label: company.displayName || company.legalName },
              ]}
              className="mb-1"
            />
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 dark:text-slate-400">Verification Review</p>
            <h1 className="text-3xl font-bold tracking-tight">{company.displayName || company.legalName}</h1>
            <div className="flex flex-wrap items-center gap-2">
              <span className={statusChip(verificationStatus)}>{verificationStatus.replaceAll("_", " ")}</span>
              <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-semibold text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
                {formatTrack(company.businessTrack)}
              </span>
            </div>
          </div>
          <Link
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100 dark:border-white/20 dark:hover:bg-white/10"
            href="/dashboard/company-verifications"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Directory
          </Link>
        </div>
      </header>

      <div className="p-4 md:p-6">
        <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
          <div className="space-y-4">
            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Verification Status" value={verificationStatus.replaceAll("_", " ")} icon={<ShieldCheck className="h-4 w-4" />} />
              <StatCard label="Business Track" value={formatTrack(company.businessTrack)} icon={<Building2 className="h-4 w-4" />} />
              <StatCard label="Members" value={String(company.members.length)} icon={<Users className="h-4 w-4" />} />
              <StatCard label="Documents" value={String(company.documents.length)} icon={<FileText className="h-4 w-4" />} />
            </section>

            <Card className="border-slate-300/70 bg-white dark:border-white/10 dark:bg-[#0f172a]">
              <CardHeader className="border-b border-slate-300/70 dark:border-white/10">
                <CardTitle>Company Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 p-5 text-sm">
                <div className="rounded-xl border border-slate-200 bg-gradient-to-r from-slate-50 to-white p-4 dark:border-white/10 dark:from-white/5 dark:to-transparent">
                  <p className="text-xs uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">Company Identity</p>
                  <p className="mt-1 text-lg font-semibold">{company.displayName || company.legalName}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{company.legalName}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="rounded-full bg-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-white/10 dark:text-slate-200">
                      {formatTrack(company.businessTrack)}
                    </span>
                    <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-medium text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
                      {company.status}
                    </span>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                      {company.isTrustBadge ? company.trustBadgeLevel ?? "Trust badge requested" : "No trust badge"}
                    </span>
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <InfoTile label="Registration Number" value={company.registrationNo ?? "N/A"} />
                  <InfoTile label="TIN Number" value={company.tinNumber ?? "N/A"} />
                  <InfoTile label="Country" value={company.countryCode} />
                  <InfoTile label="Region / City" value={`${company.region ?? "N/A"} / ${company.city ?? "N/A"}`} />
                  <InfoTile label="Phone" value={company.phone ?? "N/A"} />
                  <InfoTile label="Email" value={company.email ?? "N/A"} />
                  <InfoTile label="Website" value={company.website ?? "N/A"} />
                  <InfoTile label="Address" value={[company.addressLine1, company.addressLine2].filter(Boolean).join(", ") || "N/A"} />
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-300/70 bg-white dark:border-white/10 dark:bg-[#0f172a]">
              <CardHeader className="border-b border-slate-300/70 dark:border-white/10">
                <CardTitle>Uploaded Documents</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 p-5">
                {company.documents.length > 0 ? (
                  company.documents.map((doc) => {
                    const latestCheck = doc.checks[0];
                    const hasPassed = latestCheck?.result === "PASS";
                    const olderChecks = doc.checks.slice(1);
                    const initialCheck =
                      latestCheck?.result === "PASS"
                        ? {
                            result: latestCheck.result,
                            score: latestCheck.score ? Number((Number(latestCheck.score) * 10).toFixed(2)).toString() : "",
                            details: latestCheck.details ?? "",
                          }
                        : undefined;

                    return (
                    <article className="rounded-xl border border-slate-200 p-4 text-sm dark:border-white/10" key={doc.id}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold">{doc.originalFileName ?? doc.type}</p>
                            {hasPassed ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : null}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {doc.type} • {doc.mimeType ?? "Unknown format"} • {doc.status}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <DocumentVerificationCheckModal
                            documentId={doc.id}
                            documentName={doc.originalFileName ?? doc.type}
                            fileUrl={doc.fileUrl}
                            mimeType={doc.mimeType}
                            initialCheck={initialCheck}
                          />
                          <a
                            className="inline-flex rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium hover:bg-slate-100 dark:border-white/20 dark:hover:bg-white/10"
                            href={doc.fileUrl}
                            rel="noreferrer"
                            target="_blank"
                          >
                            Open File
                          </a>
                        </div>
                      </div>
                      <div className="mt-3 grid gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600 dark:bg-white/5 dark:text-slate-300 sm:grid-cols-2">
                        <span>Uploaded: {formatDate(doc.createdAt)}</span>
                        <span>Issue: {doc.issueDate ? formatDate(doc.issueDate) : "N/A"}</span>
                        <span>Expiry: {doc.expiryDate ? formatDate(doc.expiryDate) : "N/A"}</span>
                        <span>Uploader: {doc.uploadedBy ? `${doc.uploadedBy.name} (${doc.uploadedBy.email})` : "Unknown"}</span>
                      </div>
                      <div className="mt-3 space-y-1 rounded-lg border border-dashed border-slate-200 p-3 dark:border-white/15">
                        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">Verification Checks</p>
                        {latestCheck ? (
                          <>
                            <div className="rounded-md bg-slate-50 px-2 py-1.5 text-xs dark:bg-white/5">
                              <p className="font-medium">
                                {latestCheck.checkName} • {latestCheck.result}
                              </p>
                              <p className="text-slate-500 dark:text-slate-400">
                                Score: {latestCheck.score ? Number((Number(latestCheck.score) * 10).toFixed(2)).toString() : "N/A"} / 10 • {formatDate(latestCheck.createdAt)}
                              </p>
                              {latestCheck.details ? <p className="text-slate-600 dark:text-slate-300">{latestCheck.details}</p> : null}
                            </div>
                            {olderChecks.length > 0 ? (
                              <details className="rounded-md border border-slate-200 px-2 py-1 dark:border-white/10">
                                <summary className="cursor-pointer text-xs font-medium text-slate-600 dark:text-slate-300">
                                  Show {olderChecks.length} older check{olderChecks.length > 1 ? "s" : ""}
                                </summary>
                                <div className="mt-2 space-y-1">
                                  {olderChecks.map((check) => (
                                    <div className="rounded-md bg-slate-50 px-2 py-1.5 text-xs dark:bg-white/5" key={check.id}>
                                      <p className="font-medium">
                                        {check.checkName} • {check.result}
                                      </p>
                                      <p className="text-slate-500 dark:text-slate-400">
                                        Score: {check.score ? Number((Number(check.score) * 10).toFixed(2)).toString() : "N/A"} / 10 • {formatDate(check.createdAt)}
                                      </p>
                                      {check.details ? <p className="text-slate-600 dark:text-slate-300">{check.details}</p> : null}
                                    </div>
                                  ))}
                                </div>
                              </details>
                            ) : null}
                          </>
                        ) : (
                          <p className="text-xs text-slate-500 dark:text-slate-400">No verification checks recorded yet.</p>
                        )}
                      </div>
                    </article>
                  )})
                ) : (
                  <p className="text-sm text-slate-500 dark:text-slate-400">No uploaded documents were found for this company yet.</p>
                )}
              </CardContent>
            </Card>
          </div>

          <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">
            <Card className="border-slate-300/70 bg-white dark:border-white/10 dark:bg-[#0f172a]">
              <CardHeader className="border-b border-slate-300/70 dark:border-white/10">
                <CardTitle>Take Action</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 p-5">
                <p className="text-sm text-slate-500 dark:text-slate-400">Change verification status after reviewing profile and documents.</p>
                <VerificationStatusActions companyId={company.id} currentStatus={verificationStatus} />
              </CardContent>
            </Card>

            <Card className="border-slate-300/70 bg-white dark:border-white/10 dark:bg-[#0f172a]">
              <CardHeader className="border-b border-slate-300/70 dark:border-white/10">
                <CardTitle>Seller account</CardTitle>
              </CardHeader>
              <CardContent className="p-5">
                <SellerLockActions
                  companyId={company.id}
                  locked={company.status === "SUSPENDED"}
                  lockedAt={company.suspendedAt?.toISOString() ?? null}
                  reason={company.suspensionReason}
                />
              </CardContent>
            </Card>

            <Card className="border-slate-300/70 bg-white dark:border-white/10 dark:bg-[#0f172a]">
              <CardHeader className="border-b border-slate-300/70 dark:border-white/10">
                <CardTitle>Verification Snapshot</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 p-5 text-sm">
                <div className="rounded-xl border border-slate-200 bg-gradient-to-r from-slate-50 to-white p-4 dark:border-white/10 dark:from-white/5 dark:to-transparent">
                  <p className="text-xs uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">Current Verification State</p>
                  <p className="mt-1 text-lg font-semibold">{verificationStatus.replaceAll("_", " ")}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Reviewer: {company.verification?.reviewedBy ? `${company.verification.reviewedBy.name}` : "Unassigned"}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className={statusChip(verificationStatus)}>{verificationStatus.replaceAll("_", " ")}</span>
                    <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-medium text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
                      Risk: {company.verification?.riskScore ? Number(company.verification.riskScore).toFixed(2) : "N/A"}
                    </span>
                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                      Confidence: {company.verification?.overallConfidence ? Number(company.verification.overallConfidence).toFixed(2) : "N/A"}
                    </span>
                  </div>
                </div>

                <div className="grid gap-3">
                  <InfoTile label="Submitted At" value={company.verification?.submittedAt ? formatDate(company.verification.submittedAt) : "N/A"} />
                  <InfoTile label="Reviewed At" value={company.verification?.reviewedAt ? formatDate(company.verification.reviewedAt) : "N/A"} />
                  <InfoTile
                    label="Reviewed By"
                    value={company.verification?.reviewedBy ? `${company.verification.reviewedBy.name} (${company.verification.reviewedBy.email})` : "N/A"}
                  />
                  <InfoTile label="Rejection Reason" value={company.verification?.rejectionReason ?? "N/A"} />
                  <InfoTile label="Created At" value={formatDate(company.createdAt)} />
                  <InfoTile label="Updated At" value={formatDate(company.updatedAt)} />
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-300/70 bg-white dark:border-white/10 dark:bg-[#0f172a]">
              <CardHeader className="border-b border-slate-300/70 dark:border-white/10">
                <CardTitle>Decision Timeline</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 p-5">
                {company.verification?.decisions?.length ? (
                  company.verification.decisions.map((decision) => (
                    <div className="rounded-lg border border-slate-200 p-3 text-sm dark:border-white/10" key={decision.id}>
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium">{decision.decisionType.replaceAll("_", " ")}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{formatDate(decision.decidedAt)}</p>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        By: {decision.decidedBy ? `${decision.decidedBy.name} (${decision.decidedBy.email})` : "System"}
                      </p>
                      {decision.reason ? <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{decision.reason}</p> : null}
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-500 dark:text-slate-400">No verification decisions recorded yet.</p>
                )}
              </CardContent>
            </Card>

            <Card className="border-slate-300/70 bg-white dark:border-white/10 dark:bg-[#0f172a]">
              <CardHeader className="border-b border-slate-300/70 dark:border-white/10">
                <CardTitle>Company Members</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 p-5">
                {company.members.length > 0 ? (
                  company.members.map((member) => (
                    <div className="rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-white/10" key={member.user.id}>
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="font-medium">{member.user.name}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{member.user.email}</p>
                        </div>
                        <div className="text-right text-xs">
                          <p className="font-medium">{member.role}</p>
                          <p className="text-slate-500 dark:text-slate-400">{member.status}</p>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-500 dark:text-slate-400">No company members found.</p>
                )}
              </CardContent>
            </Card>
          </aside>
        </div>
      </div>
    </>
  );
}

function StatCard({ label, value, icon }: { label: string; value: string; icon: ReactNode }) {
  return (
    <Card className="border-slate-300/70 bg-white dark:border-white/10 dark:bg-[#0f172a]">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</CardTitle>
        <span className="rounded-md bg-violet-100 p-1.5 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">{icon}</span>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
      </CardContent>
    </Card>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-white/10 dark:bg-white/5">
      <p className="text-xs uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 text-sm font-medium">{value}</p>
    </div>
  );
}

function formatTrack(track: "local_ecommerce" | "international_b2b" | "global") {
  if (track === "local_ecommerce") return "Local Ecommerce";
  if (track === "international_b2b") return "International B2B";
  return "Global";
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function statusChip(status: string) {
  if (status === "APPROVED") return "inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300";
  if (status === "REJECTED") return "inline-flex rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300";
  if (status === "ESCALATED") return "inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300";
  if (status === "IN_REVIEW") return "inline-flex rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-700 dark:bg-sky-500/20 dark:text-sky-300";
  return "inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-500/20 dark:text-slate-300";
}
