import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Upload,
  Users,
  XCircle,
} from "lucide-react";
import type { ReactNode } from "react";

type CompanyProfileData = {
  id: string;
  legalName: string;
  displayName: string;
  businessTrack: string;
  registrationNo: string | null;
  tinNumber: string | null;
  countryCode: string;
  region: string | null;
  city: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  status: string;
  isTrustBadge: boolean;
  trustBadgeLevel: string | null;
  createdAt: Date;
  updatedAt: Date;
  membersCount: number;
  documentsCount: number;
  verificationStatus: string;
};

type DocumentItem = {
  id: string;
  type: string;
  fileUrl: string;
  originalFileName: string | null;
  mimeType: string | null;
  status: string;
  issueDate: Date | null;
  expiryDate: Date | null;
  createdAt: Date;
  uploadedBy: {
    name: string;
    email: string;
  } | null;
};

type CompanyProfileViewProps = {
  company: CompanyProfileData;
  documents?: DocumentItem[];
};

export function CompanyProfileView({ company, documents }: CompanyProfileViewProps) {
  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#0f172a] p-6 text-white dark:border-white/10 dark:from-[#0c1222] dark:via-[#111d35] dark:to-[#0c1222]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(59,130,246,0.12),transparent_60%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(139,92,246,0.08),transparent_50%)]" />

        <div className="relative">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-sm">
                <Building2 className="h-7 w-7" />
              </div>
              <h2 className="text-2xl font-bold">{company.displayName}</h2>
              <p className="mt-1 text-sm text-white/60">{company.legalName}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                {formatTrack(company.businessTrack)}
              </span>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-sm ${companyStatusColor(company.status)}`}>
                {company.status}
              </span>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-sm ${verificationStatusColor(company.verificationStatus)}`}>
                {company.verificationStatus.replaceAll("_", " ")}
              </span>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <QuickStat
              icon={<ShieldCheck className="h-4 w-4" />}
              label="Verification"
              value={company.verificationStatus.replaceAll("_", " ")}
            />
            <QuickStat
              icon={<Users className="h-4 w-4" />}
              label="Team Members"
              value={String(company.membersCount)}
            />
            <QuickStat
              icon={<FileText className="h-4 w-4" />}
              label="Documents"
              value={String(company.documentsCount)}
            />
            <QuickStat
              icon={<Building2 className="h-4 w-4" />}
              label="Trust Badge"
              value={
                company.isTrustBadge
                  ? company.trustBadgeLevel ?? "Active"
                  : "None"
              }
            />
          </div>
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Business Identity */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0f172a]">
          <h3 className="mb-4 flex items-center gap-2 text-base font-bold">
            <Building2 className="h-4 w-4 text-violet-500" />
            Business Identity
          </h3>
          <div className="space-y-3">
            <InfoRow label="Legal Name" value={company.legalName} />
            <InfoRow label="Display Name" value={company.displayName} />
            <InfoRow
              label="Registration Number"
              value={company.registrationNo ?? "Not provided"}
            />
            <InfoRow
              label="TIN Number"
              value={company.tinNumber ?? "Not provided"}
            />
            <InfoRow
              label="Business Track"
              value={formatTrack(company.businessTrack)}
            />
            <InfoRow label="Company Status" value={company.status} />
          </div>
        </div>

        {/* Contact Information */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0f172a]">
          <h3 className="mb-4 flex items-center gap-2 text-base font-bold">
            <Phone className="h-4 w-4 text-violet-500" />
            Contact Information
          </h3>
          <div className="space-y-3">
            <InfoRow
              label="Phone"
              value={company.phone ?? "Not provided"}
              icon={<Phone className="h-3.5 w-3.5 text-slate-400" />}
            />
            <InfoRow
              label="Email"
              value={company.email ?? "Not provided"}
              icon={<Mail className="h-3.5 w-3.5 text-slate-400" />}
            />
            <InfoRow
              label="Website"
              value={company.website ?? "Not provided"}
              icon={<Globe className="h-3.5 w-3.5 text-slate-400" />}
            />
          </div>
        </div>

        {/* Location */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0f172a]">
          <h3 className="mb-4 flex items-center gap-2 text-base font-bold">
            <MapPin className="h-4 w-4 text-violet-500" />
            Location
          </h3>
          <div className="space-y-3">
            <InfoRow label="Country" value={company.countryCode} />
            <InfoRow
              label="Region"
              value={company.region ?? "Not provided"}
            />
            <InfoRow label="City" value={company.city ?? "Not provided"} />
            <InfoRow
              label="Address Line 1"
              value={company.addressLine1 ?? "Not provided"}
            />
            {company.addressLine2 && (
              <InfoRow label="Address Line 2" value={company.addressLine2} />
            )}
          </div>
        </div>

        {/* Timeline */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0f172a]">
          <h3 className="mb-4 flex items-center gap-2 text-base font-bold">
            <FileText className="h-4 w-4 text-violet-500" />
            Company Timeline
          </h3>
          <div className="space-y-3">
            <InfoRow
              label="Registered"
              value={formatDate(company.createdAt)}
            />
            <InfoRow
              label="Last Updated"
              value={formatDate(company.updatedAt)}
            />
            <InfoRow
              label="Trust Badge"
              value={
                company.isTrustBadge
                  ? company.trustBadgeLevel ?? "Requested"
                  : "Not requested"
              }
            />
          </div>
        </div>
      </div>

      {/* Uploaded Documents */}
      {documents && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0f172a]">
          <h3 className="mb-4 flex items-center gap-2 text-base font-bold">
            <Upload className="h-4 w-4 text-violet-500" />
            Uploaded Documents
            {documents.length > 0 && (
              <span className="ml-auto rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-700 dark:bg-violet-500/15 dark:text-violet-400">
                {documents.length}
              </span>
            )}
          </h3>

          {documents.length > 0 ? (
            <div className="space-y-3">
              {documents.map((doc) => (
                <article
                  key={doc.id}
                  className="group rounded-xl border border-slate-100 bg-gradient-to-r from-slate-50/50 to-white p-4 transition-all hover:border-slate-200 hover:shadow-sm dark:border-white/5 dark:from-white/[0.02] dark:to-transparent dark:hover:border-white/10"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#0f172a] dark:text-white">
                          {doc.originalFileName ?? doc.type.replaceAll("_", " ")}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-700 dark:bg-violet-500/15 dark:text-violet-400">
                            {doc.type.replaceAll("_", " ")}
                          </span>
                          <DocumentStatusBadge status={doc.status} />
                          {doc.mimeType && (
                            <span className="text-[10px] text-slate-400 dark:text-slate-500">
                              {doc.mimeType}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <a
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-all hover:border-blue-300 hover:text-blue-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:border-blue-500/30 dark:hover:text-blue-400"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Open File
                    </a>
                  </div>

                  <div className="mt-3 grid gap-2 rounded-lg bg-slate-50 p-3 text-xs dark:bg-white/[0.03] sm:grid-cols-2 lg:grid-cols-4">
                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <Upload className="h-3 w-3" />
                      <span>Uploaded: {formatDate(doc.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <Calendar className="h-3 w-3" />
                      <span>Issued: {doc.issueDate ? formatDate(doc.issueDate) : "N/A"}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <Clock className="h-3 w-3" />
                      <span>Expires: {doc.expiryDate ? formatDate(doc.expiryDate) : "N/A"}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <Users className="h-3 w-3" />
                      <span className="truncate">
                        {doc.uploadedBy ? doc.uploadedBy.name : "Unknown"}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 py-10 dark:border-white/10 dark:bg-white/[0.02]">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400 dark:bg-white/5">
                <FileText className="h-6 w-6" />
              </div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                No documents uploaded yet
              </p>
              <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                Upload your business documents to start the verification process
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ── sub‑components ─────────────────────────── */

function QuickStat({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-white/5 p-3 backdrop-blur-sm">
      <div className="mb-1 flex items-center gap-1.5 text-white/50">
        {icon}
        <span className="text-[10px] font-semibold uppercase tracking-wider">
          {label}
        </span>
      </div>
      <p className="text-sm font-bold">{value}</p>
    </div>
  );
}

function InfoRow({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 p-3 dark:border-white/5 dark:bg-white/[0.03]">
      <div className="flex items-center gap-2">
        {icon}
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {label}
        </span>
      </div>
      <span className="text-right text-sm font-semibold">{value}</span>
    </div>
  );
}

/* ── helpers ─────────────────────────────────── */

function DocumentStatusBadge({ status }: { status: string }) {
  if (status === "APPROVED" || status === "PASS") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
        <CheckCircle2 className="h-2.5 w-2.5" />
        Approved
      </span>
    );
  }
  if (status === "REJECTED" || status === "FAIL") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 dark:bg-rose-500/15 dark:text-rose-400">
        <XCircle className="h-2.5 w-2.5" />
        Rejected
      </span>
    );
  }
  if (status === "IN_REVIEW") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700 dark:bg-sky-500/15 dark:text-sky-400">
        <Clock className="h-2.5 w-2.5" />
        In Review
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-white/5 dark:text-slate-400">
      <Clock className="h-2.5 w-2.5" />
      {status.replaceAll("_", " ")}
    </span>
  );
}

function formatTrack(track: string) {
  if (track === "local_ecommerce") return "Local Ecommerce";
  if (track === "international_b2b") return "International B2B";
  return "Global";
}

function companyStatusColor(status: string) {
  if (status === "VERIFIED") return "bg-emerald-500/20 text-emerald-300";
  if (status === "SUSPENDED") return "bg-rose-500/20 text-rose-300";
  if (status === "REJECTED") return "bg-rose-500/20 text-rose-300";
  if (status === "PENDING_VERIFICATION")
    return "bg-amber-500/20 text-amber-300";
  return "bg-white/10 text-white/60";
}

function verificationStatusColor(status: string) {
  if (status === "APPROVED") return "bg-emerald-500/20 text-emerald-300";
  if (status === "REJECTED") return "bg-rose-500/20 text-rose-300";
  if (status === "ESCALATED") return "bg-amber-500/20 text-amber-300";
  if (status === "IN_REVIEW") return "bg-sky-500/20 text-sky-300";
  return "bg-white/10 text-white/60";
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(date);
}
