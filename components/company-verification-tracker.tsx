import {
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";

type VerificationStatus =
  | "NOT_SUBMITTED"
  | "IN_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "ESCALATED";

type CheckResult = "PASS" | "FAIL" | "WARNING";

type DecisionType =
  | "AUTO_APPROVED"
  | "MANUAL_APPROVED"
  | "MANUAL_REJECTED"
  | "MANUAL_ESCALATED";

type VerificationCheck = {
  id: string;
  checkName: string;
  result: CheckResult;
  score: string | number | null;
  details: string | null;
  createdAt: Date;
};

type CompanyDocument = {
  id: string;
  type: string;
  originalFileName: string | null;
  mimeType: string | null;
  status: string;
  issueDate: Date | null;
  expiryDate: Date | null;
  createdAt: Date;
  checks: VerificationCheck[];
};

type VerificationDecision = {
  id: string;
  decisionType: DecisionType;
  reason: string | null;
  decidedAt: Date;
};

type CompanyVerificationData = {
  status: VerificationStatus;
  submittedAt: Date | null;
  reviewedAt: Date | null;
  rejectionReason: string | null;
  decisions: VerificationDecision[];
};

type CompanyVerificationTrackerProps = {
  verification: CompanyVerificationData | null;
  documents: CompanyDocument[];
  companyName: string;
};

const STAGES = [
  {
    key: "profile",
    label: "Company Profile",
    description: "Complete your company information",
  },
  {
    key: "documents",
    label: "Document Upload",
    description: "Upload required verification documents",
  },
  {
    key: "submitted",
    label: "Submitted for Review",
    description: "Your application has been submitted",
  },
  {
    key: "in_review",
    label: "Under Review",
    description: "Our team is reviewing your application",
  },
  {
    key: "decision",
    label: "Decision",
    description: "Final verification decision",
  },
] as const;

type StageStatus = "completed" | "current" | "pending" | "error";

function getStageStatuses(
  verification: CompanyVerificationData | null,
  documents: CompanyDocument[]
): StageStatus[] {
  const status = verification?.status ?? "NOT_SUBMITTED";
  const hasDocuments = documents.length > 0;

  if (status === "APPROVED") {
    return ["completed", "completed", "completed", "completed", "completed"];
  }

  if (status === "REJECTED") {
    return ["completed", "completed", "completed", "completed", "error"];
  }

  if (status === "ESCALATED") {
    return ["completed", "completed", "completed", "current", "pending"];
  }

  if (status === "IN_REVIEW") {
    return ["completed", "completed", "completed", "current", "pending"];
  }

  // NOT_SUBMITTED
  if (hasDocuments) {
    return ["completed", "completed", "current", "pending", "pending"];
  }

  return ["completed", "current", "pending", "pending", "pending"];
}

function stageIcon(stage: (typeof STAGES)[number]["key"], status: StageStatus) {
  const sizeClass = "h-5 w-5";

  if (status === "completed") {
    return <CheckCircle2 className={`${sizeClass} text-emerald-500`} />;
  }

  if (status === "error") {
    return <XCircle className={`${sizeClass} text-rose-500`} />;
  }

  if (status === "current") {
    if (stage === "in_review") {
      return <Clock className={`${sizeClass} animate-pulse text-sky-500`} />;
    }
    return <Circle className={`${sizeClass} text-sky-500 fill-sky-500`} />;
  }

  return <Circle className={`${sizeClass} text-slate-300 dark:text-slate-600`} />;
}

function stageConnector(status: StageStatus, nextStatus: StageStatus) {
  if (status === "completed" && (nextStatus === "completed" || nextStatus === "current" || nextStatus === "error")) {
    return "bg-emerald-400 dark:bg-emerald-500";
  }
  if (status === "current") {
    return "bg-gradient-to-b from-sky-400 to-slate-200 dark:from-sky-500 dark:to-slate-700";
  }
  if (status === "error") {
    return "bg-rose-300 dark:bg-rose-500/50";
  }
  return "bg-slate-200 dark:bg-slate-700";
}

export function CompanyVerificationTracker({
  verification,
  documents,
  companyName,
}: CompanyVerificationTrackerProps) {
  const stageStatuses = getStageStatuses(verification, documents);
  const verificationStatus = verification?.status ?? "NOT_SUBMITTED";

  return (
    <div className="space-y-6">
      {/* Overall Status Banner */}
      <div className={`rounded-2xl border p-5 ${statusBannerStyle(verificationStatus)}`}>
        <div className="flex items-center gap-3">
          {statusBannerIcon(verificationStatus)}
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.15em] opacity-75">
              Verification Status
            </p>
            <p className="text-lg font-bold">
              {statusLabel(verificationStatus)}
            </p>
          </div>
        </div>
        {verificationStatus === "REJECTED" && verification?.rejectionReason && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50/50 p-3 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
            <p className="font-semibold">Reason for rejection:</p>
            <p className="mt-1">{verification.rejectionReason}</p>
          </div>
        )}
      </div>

      {/* Vertical Stepper Timeline */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0f172a]">
        <h3 className="mb-6 text-lg font-bold">Verification Progress</h3>
        <div className="relative">
          {STAGES.map((stage, index) => {
            const status = stageStatuses[index];
            const isLast = index === STAGES.length - 1;
            const nextStatus = isLast ? "pending" : stageStatuses[index + 1];

            return (
              <div key={stage.key} className="relative flex gap-4 pb-8 last:pb-0">
                {/* Connector line */}
                {!isLast && (
                  <div className="absolute left-[9.5px] top-[28px] bottom-0 w-[3px]">
                    <div className={`h-full w-full rounded-full ${stageConnector(status, nextStatus as StageStatus)}`} />
                  </div>
                )}

                {/* Icon */}
                <div className="relative z-10 flex-shrink-0 pt-0.5">
                  {stageIcon(stage.key, status)}
                </div>

                {/* Content */}
                <div className={`flex-1 rounded-xl border p-4 transition-all ${stageCardStyle(status)}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className={`text-sm font-semibold ${status === "pending" ? "text-slate-400 dark:text-slate-500" : ""}`}>
                      {stage.label}
                    </p>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${stageBadgeStyle(status)}`}>
                      {status === "error" ? "rejected" : status}
                    </span>
                  </div>
                  <p className={`mt-1 text-xs ${status === "pending" ? "text-slate-300 dark:text-slate-600" : "text-slate-500 dark:text-slate-400"}`}>
                    {stage.description}
                  </p>

                  {/* Extra details for specific stages */}
                  {stage.key === "documents" && status !== "pending" && (
                    <div className="mt-3 space-y-1.5">
                      {documents.length > 0 ? (
                        documents.map((doc) => (
                          <DocumentRow key={doc.id} document={doc} />
                        ))
                      ) : (
                        <p className="text-xs text-amber-600 dark:text-amber-400">
                          No documents uploaded yet
                        </p>
                      )}
                    </div>
                  )}

                  {stage.key === "submitted" && verification?.submittedAt && (
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                      Submitted on {formatDate(verification.submittedAt)}
                    </p>
                  )}

                  {stage.key === "in_review" && status === "current" && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-500" />
                      <p className="text-xs text-sky-600 dark:text-sky-400">
                        Currently being reviewed by our team
                      </p>
                    </div>
                  )}

                  {stage.key === "decision" && verification?.decisions && verification.decisions.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {verification.decisions.slice(0, 3).map((decision) => (
                        <div
                          key={decision.id}
                          className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-xs dark:border-white/5 dark:bg-white/5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold">
                              {decision.decisionType.replaceAll("_", " ")}
                            </span>
                            <span className="text-slate-500 dark:text-slate-400">
                              {formatDate(decision.decidedAt)}
                            </span>
                          </div>
                          {decision.reason && (
                            <p className="mt-1 text-slate-600 dark:text-slate-300">
                              {decision.reason}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Document Verification Summary */}
      {documents.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0f172a]">
          <h3 className="mb-4 text-lg font-bold">Document Verification Details</h3>
          <div className="space-y-3">
            {documents.map((doc) => {
              const latestCheck = doc.checks[0];
              return (
                <article
                  key={doc.id}
                  className="rounded-xl border border-slate-200 p-4 dark:border-white/10"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-slate-400" />
                      <p className="text-sm font-semibold">
                        {doc.originalFileName ?? doc.type}
                      </p>
                    </div>
                    <span className={docStatusBadge(doc.status)}>
                      {doc.status.replaceAll("_", " ")}
                    </span>
                  </div>
                  <div className="mt-2 grid gap-2 text-xs text-slate-500 dark:text-slate-400 sm:grid-cols-3">
                    <span>Type: {formatDocType(doc.type)}</span>
                    <span>
                      Uploaded: {formatDate(doc.createdAt)}
                    </span>
                    <span>
                      Expires:{" "}
                      {doc.expiryDate ? formatDate(doc.expiryDate) : "N/A"}
                    </span>
                  </div>

                  {/* Verification Checks */}
                  {doc.checks.length > 0 && (
                    <div className="mt-3 space-y-1.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        Checks
                      </p>
                      {doc.checks.map((check) => (
                        <div
                          key={check.id}
                          className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-1.5 text-xs dark:bg-white/5"
                        >
                          {check.result === "PASS" ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                          ) : check.result === "FAIL" ? (
                            <XCircle className="h-3.5 w-3.5 text-rose-500" />
                          ) : (
                            <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />
                          )}
                          <span className="font-medium">{check.checkName}</span>
                          {check.score != null && (
                            <span className="ml-auto text-slate-400 dark:text-slate-500">
                              Score:{" "}
                              {Number(
                                (Number(check.score) * 10).toFixed(2)
                              )}{" "}
                              / 10
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── small helpers ─────────────────────────────────────── */

function DocumentRow({ document: doc }: { document: CompanyDocument }) {
  const hasChecks = doc.checks.length > 0;
  const passed = doc.checks.every((c) => c.result === "PASS");

  return (
    <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs dark:bg-white/5">
      {hasChecks && passed ? (
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
      ) : hasChecks ? (
        <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />
      ) : (
        <Clock className="h-3.5 w-3.5 text-slate-400" />
      )}
      <span className="font-medium">
        {doc.originalFileName ?? doc.type}
      </span>
      <span className="ml-auto text-slate-400 dark:text-slate-500">
        {doc.status.replaceAll("_", " ")}
      </span>
    </div>
  );
}

function statusBannerStyle(status: VerificationStatus) {
  if (status === "APPROVED")
    return "border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 dark:border-emerald-500/20 dark:from-emerald-950/40 dark:to-teal-950/40";
  if (status === "REJECTED")
    return "border-rose-200 bg-gradient-to-r from-rose-50 to-pink-50 dark:border-rose-500/20 dark:from-rose-950/40 dark:to-pink-950/40";
  if (status === "ESCALATED")
    return "border-amber-200 bg-gradient-to-r from-amber-50 to-yellow-50 dark:border-amber-500/20 dark:from-amber-950/40 dark:to-yellow-950/40";
  if (status === "IN_REVIEW")
    return "border-sky-200 bg-gradient-to-r from-sky-50 to-blue-50 dark:border-sky-500/20 dark:from-sky-950/40 dark:to-blue-950/40";
  return "border-slate-200 bg-gradient-to-r from-slate-50 to-gray-50 dark:border-white/10 dark:from-slate-900/40 dark:to-gray-900/40";
}

function statusBannerIcon(status: VerificationStatus) {
  if (status === "APPROVED")
    return (
      <div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300">
        <ShieldCheck className="h-6 w-6" />
      </div>
    );
  if (status === "REJECTED")
    return (
      <div className="rounded-xl bg-rose-100 p-2.5 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300">
        <XCircle className="h-6 w-6" />
      </div>
    );
  if (status === "ESCALATED")
    return (
      <div className="rounded-xl bg-amber-100 p-2.5 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300">
        <ShieldAlert className="h-6 w-6" />
      </div>
    );
  if (status === "IN_REVIEW")
    return (
      <div className="rounded-xl bg-sky-100 p-2.5 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300">
        <Clock className="h-6 w-6" />
      </div>
    );
  return (
    <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600 dark:bg-white/10 dark:text-slate-300">
      <Circle className="h-6 w-6" />
    </div>
  );
}

function statusLabel(status: VerificationStatus) {
  if (status === "APPROVED") return "Verified & Approved";
  if (status === "REJECTED") return "Verification Rejected";
  if (status === "ESCALATED") return "Under Escalated Review";
  if (status === "IN_REVIEW") return "Under Review";
  return "Not Yet Submitted";
}

function stageCardStyle(status: StageStatus) {
  if (status === "completed")
    return "border-emerald-100 bg-emerald-50/30 dark:border-emerald-500/10 dark:bg-emerald-950/20";
  if (status === "current")
    return "border-sky-200 bg-sky-50/50 shadow-sm shadow-sky-100 dark:border-sky-500/20 dark:bg-sky-950/30 dark:shadow-none";
  if (status === "error")
    return "border-rose-200 bg-rose-50/30 dark:border-rose-500/10 dark:bg-rose-950/20";
  return "border-slate-100 bg-slate-50/50 dark:border-white/5 dark:bg-white/[0.02]";
}

function stageBadgeStyle(status: StageStatus) {
  if (status === "completed")
    return "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300";
  if (status === "current")
    return "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300";
  if (status === "error")
    return "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300";
  return "bg-slate-100 text-slate-400 dark:bg-white/5 dark:text-slate-500";
}

function docStatusBadge(status: string) {
  if (status === "APPROVED")
    return "inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300";
  if (status === "REJECTED")
    return "inline-flex rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300";
  if (status === "IN_REVIEW")
    return "inline-flex rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:bg-sky-500/20 dark:text-sky-300";
  return "inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-500/20 dark:text-slate-300";
}

function formatDocType(type: string) {
  return type.replaceAll("_", " ");
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(date);
}
