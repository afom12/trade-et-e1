"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  FileText,
  Loader2,
  Trash2,
  UploadCloud,
  CheckCircle2,
  Clock,
  XCircle,
  ExternalLink,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
  DOCUMENT_TYPE_LABELS,
  type DocumentTypeInput,
} from "@/lib/validation/company-document";

interface CompanyDocument {
  id: string;
  type: DocumentTypeInput;
  fileUrl: string;
  originalFileName: string | null;
  mimeType: string | null;
  status: "NOT_SUBMITTED" | "IN_REVIEW" | "APPROVED" | "REJECTED" | "ESCALATED";
  issueDate: string | null;
  expiryDate: string | null;
  createdAt: string;
}

const STATUS_META: Record<string, { label: string; className: string; icon: typeof Clock }> = {
  IN_REVIEW: {
    label: "Under review",
    className: "bg-amber-500/10 text-amber-600 border-amber-500/30 dark:text-amber-400",
    icon: Clock,
  },
  APPROVED: {
    label: "Approved",
    className: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30 dark:text-emerald-400",
    icon: CheckCircle2,
  },
  REJECTED: {
    label: "Rejected",
    className: "bg-rose-500/10 text-rose-600 border-rose-500/30 dark:text-rose-400",
    icon: XCircle,
  },
  ESCALATED: {
    label: "Escalated",
    className: "bg-purple-500/10 text-purple-600 border-purple-500/30 dark:text-purple-400",
    icon: Clock,
  },
  NOT_SUBMITTED: {
    label: "Not submitted",
    className: "bg-slate-500/10 text-slate-600 border-slate-500/30 dark:text-slate-400",
    icon: Clock,
  },
};

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ACCEPTED = "application/pdf,image/png,image/jpeg,image/webp";

export function CompanyDocumentsPanel({ companyId }: { companyId: string }) {
  const { toast } = useToast();
  const [documents, setDocuments] = useState<CompanyDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadingType, setUploadingType] = useState<DocumentTypeInput | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [pendingType, setPendingType] = useState<DocumentTypeInput | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/company/documents?companyId=${companyId}`);
      const data = await res.json();
      if (res.ok) setDocuments(data.documents || []);
    } catch (err) {
      console.error("Failed to load documents:", err);
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    void fetchDocuments();
  }, [fetchDocuments]);

  const pickFile = (type: DocumentTypeInput) => {
    setPendingType(type);
    fileInputRef.current?.click();
  };

  const handleFile = async (file: File) => {
    const type = pendingType;
    setPendingType(null);
    if (!type) return;

    if (file.size > MAX_FILE_BYTES) {
      toast({
        title: "File too large",
        description: "Maximum file size is 10MB.",
        variant: "destructive",
      });
      return;
    }

    setUploadingType(type);
    try {
      // Step 1 — put the file in storage.
      const formData = new FormData();
      formData.append("file", file);
      const uploadRes = await fetch("/api/upload", { method: "POST", body: formData });
      const uploadData = await uploadRes.json();

      if (!uploadData.url || uploadData.isFallback) {
        toast({
          title: "Upload failed",
          description: "The file could not be stored. Please try again.",
          variant: "destructive",
        });
        return;
      }

      // Step 2 — record it against the company for admin review.
      const res = await fetch("/api/company/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId,
          type,
          fileUrl: uploadData.url,
          originalFileName: file.name,
          mimeType: file.type,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        toast({
          title: "Couldn't save the document",
          description: data.error || "Please try again.",
          variant: "destructive",
        });
        return;
      }

      setDocuments((prev) => [data.document, ...prev]);
      toast({
        title: "Document uploaded",
        description: "Our team will review it shortly.",
      });
    } catch (err) {
      console.error("Failed to upload document:", err);
      toast({
        title: "Upload failed",
        description: "Please check your connection and try again.",
        variant: "destructive",
      });
    } finally {
      setUploadingType(null);
    }
  };

  const handleRemove = async (doc: CompanyDocument) => {
    setRemovingId(doc.id);
    try {
      const res = await fetch(`/api/company/documents?id=${doc.id}&companyId=${companyId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          title: "Couldn't remove the document",
          description: data.error || "Please try again.",
          variant: "destructive",
        });
        return;
      }
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
      toast({ title: "Document removed" });
    } catch (err) {
      console.error("Failed to remove document:", err);
    } finally {
      setRemovingId(null);
    }
  };

  const types = Object.keys(DOCUMENT_TYPE_LABELS) as DocumentTypeInput[];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-[#0f172a] dark:text-white">Verification Documents</h2>
        <p className="text-xs text-[#64748b] dark:text-slate-400">
          Upload your business documents so our team can verify your company. PDF, PNG or JPEG, up to 10MB each.
        </p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          // Reset so picking the same file twice still fires onChange.
          e.target.value = "";
          if (file) void handleFile(file);
        }}
      />

      <div className="grid gap-2 sm:grid-cols-2">
        {types.map((type) => {
          const uploaded = documents.filter((d) => d.type === type);
          const isUploading = uploadingType === type;
          return (
            <Card key={type} className="flex items-center justify-between gap-3 p-3.5">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#0f172a] dark:text-white">
                  {DOCUMENT_TYPE_LABELS[type]}
                </p>
                <p className="text-xs text-[#94a3b8] dark:text-slate-500">
                  {uploaded.length > 0
                    ? `${uploaded.length} file${uploaded.length === 1 ? "" : "s"} uploaded`
                    : "Not uploaded yet"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => pickFile(type)}
                disabled={isUploading}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-400"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Uploading…
                  </>
                ) : (
                  <>
                    <UploadCloud className="h-3.5 w-3.5" /> Upload
                  </>
                )}
              </button>
            </Card>
          );
        })}
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-bold text-[#0f172a] dark:text-white">Uploaded files</h3>
        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
          </div>
        ) : documents.length === 0 ? (
          <Card className="flex flex-col items-center gap-2 p-10 text-center">
            <FileText className="h-9 w-9 text-slate-300 dark:text-slate-600" />
            <p className="text-sm text-[#64748b] dark:text-slate-400">
              No documents uploaded yet.
            </p>
            <p className="max-w-sm text-xs text-slate-400">
              Your company can&apos;t be verified until at least a trade license or business
              registration is provided.
            </p>
          </Card>
        ) : (
          documents.map((doc) => {
            const meta = STATUS_META[doc.status] ?? STATUS_META.IN_REVIEW;
            const StatusIcon = meta.icon;
            return (
              <Card key={doc.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    <FileText className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#0f172a] dark:text-white">
                      {doc.originalFileName || DOCUMENT_TYPE_LABELS[doc.type]}
                    </p>
                    <p className="text-xs text-[#94a3b8] dark:text-slate-500">
                      {DOCUMENT_TYPE_LABELS[doc.type]} ·{" "}
                      {new Date(doc.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${meta.className}`}
                  >
                    <StatusIcon className="h-3 w-3" /> {meta.label}
                  </span>
                  <a
                    href={doc.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-400"
                    aria-label="Open file"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  {doc.status !== "APPROVED" && (
                    <button
                      type="button"
                      onClick={() => handleRemove(doc)}
                      disabled={removingId === doc.id}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-rose-200 hover:text-rose-600 disabled:opacity-50 dark:border-white/10 dark:text-slate-400"
                      aria-label="Remove document"
                    >
                      {removingId === doc.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
