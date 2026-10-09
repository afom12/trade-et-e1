"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ExternalLink, FileText, Loader2, Mail, Phone, Plane, Plus, RefreshCw } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AVIATION_CATEGORIES,
  AVIATION_COUNTRIES,
  AVIATION_LISTING_DEAL_TYPES,
  getAviationCategory,
} from "@/features/aviation/aviation-config";
import { toast } from "@/hooks/use-toast";
import { formatRelativeTime } from "@/lib/format-relative-time";

type SubmissionStatus = "PENDING" | "APPROVED" | "REJECTED" | "CLOSED";
type ListingStatus = "PENDING" | "APPROVED" | "REJECTED" | "ARCHIVED";

interface ListingRef {
  id: string;
  title: string;
  status: ListingStatus;
}

interface Submission {
  id: string;
  requestType: "REQUIREMENT" | "LISTING" | "ENQUIRY";
  nameCompany: string;
  country: string;
  email: string;
  phone: string;
  aircraftOrService: string;
  dealType: string;
  budgetRange: string | null;
  requiredDate: string | null;
  message: string | null;
  documentUrls: string[];
  documentNames: string[];
  status: SubmissionStatus;
  adminNotes: string | null;
  emailDeliveryError: string | null;
  createdAt: string;
  listing: ListingRef | null;
  publishedListing: ListingRef | null;
}

interface Listing {
  id: string;
  title: string;
  category: string;
  country: string;
  dealType: string;
  priceLabel: string | null;
  imageUrl: string | null;
  summary: string | null;
  status: ListingStatus;
  createdAt: string;
  sourceSubmission: { id: string; nameCompany: string; email: string; phone: string } | null;
  _count: { enquiries: number };
}

type ListingDraft = {
  title: string;
  category: string;
  country: string;
  dealType: string;
  priceLabel: string;
  imageUrl: string;
  summary: string;
  sourceSubmissionId?: string;
};

const REQUEST_LABELS: Record<Submission["requestType"], string> = {
  REQUIREMENT: "Find / Need",
  LISTING: "List offer",
  ENQUIRY: "Ask question",
};

const STATUS_BADGE: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700 border-amber-300",
  APPROVED: "bg-emerald-50 text-emerald-700 border-emerald-300",
  REJECTED: "bg-rose-50 text-rose-700 border-rose-300",
  CLOSED: "bg-slate-100 text-slate-700 border-slate-300",
  ARCHIVED: "bg-slate-100 text-slate-700 border-slate-300",
};

const DEAL_TO_CATEGORY: Record<string, string> = { Sale: "sale", Lease: "lease", ACMI: "acmi", Charter: "charter" };

const emptyDraft: ListingDraft = { title: "", category: "", country: "", dealType: "", priceLabel: "", imageUrl: "", summary: "" };

async function sendJson(url: string, method: "POST" | "PATCH", body: unknown) {
  const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error ?? "Request failed.");
  return data;
}

export default function AdminAviationPage() {
  const [tab, setTab] = useState<"submissions" | "listings">("submissions");
  const [statusFilter, setStatusFilter] = useState<SubmissionStatus | "ALL">("PENDING");
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ editingId?: string; values: ListingDraft } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query = statusFilter === "ALL" ? "" : `?status=${statusFilter}`;
      const [submissionRes, listingRes] = await Promise.all([
        fetch(`/api/admin/aviation/submissions${query}`),
        fetch("/api/admin/aviation/listings"),
      ]);
      if (!submissionRes.ok || !listingRes.ok) throw new Error("Failed to load aviation data.");
      const submissionData = await submissionRes.json();
      const listingData = await listingRes.json();
      setSubmissions(submissionData.submissions);
      setCounts(submissionData.counts ?? {});
      setListings(listingData.listings);
    } catch (error) {
      toast({ title: "Could not load aviation data", description: (error as Error).message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateSubmission = async (id: string, body: { status?: SubmissionStatus; adminNotes?: string }) => {
    setBusyId(id);
    try {
      await sendJson(`/api/admin/aviation/submissions/${id}`, "PATCH", body);
      toast({ title: body.status ? `Submission marked ${body.status.toLowerCase()}` : "Notes saved" });
      await load();
    } catch (error) {
      toast({ title: "Update failed", description: (error as Error).message, variant: "destructive" });
    } finally {
      setBusyId(null);
    }
  };

  const updateListingStatus = async (id: string, status: ListingStatus) => {
    setBusyId(id);
    try {
      await sendJson(`/api/admin/aviation/listings/${id}`, "PATCH", { status });
      toast({ title: `Listing ${status === "APPROVED" ? "published" : status.toLowerCase()}` });
      await load();
    } catch (error) {
      toast({ title: "Update failed", description: (error as Error).message, variant: "destructive" });
    } finally {
      setBusyId(null);
    }
  };

  const saveDraft = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft) return;
    setBusyId("draft");
    try {
      if (draft.editingId) {
        const fields: Partial<ListingDraft> = { ...draft.values };
        delete fields.sourceSubmissionId;
        await sendJson(`/api/admin/aviation/listings/${draft.editingId}`, "PATCH", fields);
        toast({ title: "Listing updated" });
      } else {
        await sendJson("/api/admin/aviation/listings", "POST", { ...draft.values, status: "APPROVED" });
        toast({ title: "Listing published", description: "It is now visible on /aviation/listings." });
      }
      setDraft(null);
      setTab("listings");
      await load();
    } catch (error) {
      toast({ title: "Could not save listing", description: (error as Error).message, variant: "destructive" });
    } finally {
      setBusyId(null);
    }
  };

  const startPublishFrom = (submission: Submission) => {
    const country = AVIATION_COUNTRIES.find((candidate) => candidate.name.toLowerCase() === submission.country.trim().toLowerCase());
    setDraft({
      values: {
        ...emptyDraft,
        title: submission.aircraftOrService,
        category: DEAL_TO_CATEGORY[submission.dealType] ?? "",
        country: country?.name ?? "",
        dealType: submission.dealType,
        sourceSubmissionId: submission.id,
      },
    });
  };

  return (
    <div className="min-h-screen space-y-4 overflow-x-hidden bg-[#f8fafc] p-3 pb-20 text-slate-800 sm:p-4 lg:p-5 dark:bg-[#0b1020] dark:text-slate-100">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-200/80 pb-3 sm:flex-row sm:items-center dark:border-slate-800">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-[#0c244b] dark:text-white">
            <Plane className="size-5 text-[#1565C0]" /> Aviation &amp; Aircraft
          </h1>
          <p className="text-xs text-slate-500">Review submissions and publish approved listings. Only APPROVED listings are public.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
            <RefreshCw className={loading ? "animate-spin" : ""} /> Refresh
          </Button>
          <Button size="sm" onClick={() => setDraft({ values: { ...emptyDraft } })}>
            <Plus /> New listing
          </Button>
        </div>
      </div>

      <div className="flex gap-2" role="tablist">
        {(["submissions", "listings"] as const).map((value) => (
          <button
            key={value}
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={`rounded-lg px-3 py-2 text-sm font-medium capitalize ${tab === value ? "bg-[#0c244b] text-white" : "bg-white text-slate-600 border border-slate-200 dark:bg-slate-900 dark:border-slate-800"}`}
          >
            {value} {value === "submissions" ? `(${counts.PENDING ?? 0} pending)` : `(${listings.length})`}
          </button>
        ))}
      </div>

      {draft && (
        <form onSubmit={saveDraft} className="space-y-3 rounded-xl border border-blue-200 bg-white p-4 dark:border-blue-900 dark:bg-slate-900">
          <h2 className="text-sm font-semibold text-[#0c244b] dark:text-white">
            {draft.editingId ? "Edit listing" : draft.values.sourceSubmissionId ? "Publish listing from submission" : "New listing"}
          </h2>
          <p className="text-xs text-slate-500">Only public details go here. Never include owner email or phone — contact is shared after admin introduction.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <DraftInput label="Title" value={draft.values.title} onChange={(title) => setDraft({ ...draft, values: { ...draft.values, title } })} required />
            <DraftSelect label="Category" value={draft.values.category} options={AVIATION_CATEGORIES.map((c) => [c.slug, c.label])} onChange={(category) => setDraft({ ...draft, values: { ...draft.values, category } })} />
            <DraftSelect label="Country" value={draft.values.country} options={AVIATION_COUNTRIES.map((c) => [c.name, c.name])} onChange={(country) => setDraft({ ...draft, values: { ...draft.values, country } })} />
            <DraftSelect label="Deal type" value={draft.values.dealType} options={AVIATION_LISTING_DEAL_TYPES.map((d) => [d, d])} onChange={(dealType) => setDraft({ ...draft, values: { ...draft.values, dealType } })} />
            <DraftInput label="Price (blank = On request)" value={draft.values.priceLabel} onChange={(priceLabel) => setDraft({ ...draft, values: { ...draft.values, priceLabel } })} />
            <DraftInput label="Image URL (https://…)" value={draft.values.imageUrl} onChange={(imageUrl) => setDraft({ ...draft, values: { ...draft.values, imageUrl } })} />
          </div>
          <label className="block text-xs font-medium text-slate-600">
            Summary
            <textarea value={draft.values.summary} maxLength={2000} rows={3} onChange={(event) => setDraft({ ...draft, values: { ...draft.values, summary: event.target.value } })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
          </label>
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={busyId === "draft"}>
              {busyId === "draft" && <Loader2 className="animate-spin" />} {draft.editingId ? "Save changes" : "Publish listing"}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setDraft(null)}>Cancel</Button>
          </div>
        </form>
      )}

      {tab === "submissions" ? (
        <section className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(["PENDING", "APPROVED", "REJECTED", "CLOSED", "ALL"] as const).map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`rounded-full border px-3 py-1 text-xs font-medium ${statusFilter === status ? "border-[#1565C0] bg-[#1565C0] text-white" : "border-slate-200 bg-white text-slate-600 dark:bg-slate-900 dark:border-slate-800"}`}
              >
                {status === "ALL" ? "All" : status.charAt(0) + status.slice(1).toLowerCase()} {status !== "ALL" ? `(${counts[status] ?? 0})` : ""}
              </button>
            ))}
          </div>

          {loading && submissions.length === 0 ? (
            <p className="text-sm text-slate-500">Loading…</p>
          ) : submissions.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500 dark:bg-slate-900">No submissions in this view.</p>
          ) : (
            submissions.map((submission) => (
              <SubmissionCard
                key={submission.id}
                submission={submission}
                busy={busyId === submission.id}
                onStatus={(status) => void updateSubmission(submission.id, { status })}
                onSaveNotes={(adminNotes) => void updateSubmission(submission.id, { adminNotes })}
                onPublish={() => startPublishFrom(submission)}
              />
            ))
          )}
        </section>
      ) : (
        <section className="space-y-3">
          {listings.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500 dark:bg-slate-900">No listings yet. Publish one from a &ldquo;List offer&rdquo; submission or create a new listing.</p>
          ) : (
            listings.map((listing) => (
              <article key={listing.id} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1565C0]">{getAviationCategory(listing.category)?.label ?? listing.category}</p>
                    <h3 className="font-semibold text-[#0c244b] dark:text-white">{listing.title}</h3>
                    <p className="text-xs text-slate-500">
                      {listing.country} · {listing.dealType} · Price: {listing.priceLabel || "On request"} · {listing._count.enquiries} enquir{listing._count.enquiries === 1 ? "y" : "ies"}
                    </p>
                    {listing.sourceSubmission && (
                      <p className="mt-1 text-xs text-slate-500">Owner (private): {listing.sourceSubmission.nameCompany} · {listing.sourceSubmission.email} · {listing.sourceSubmission.phone}</p>
                    )}
                  </div>
                  <Badge variant="outline" className={STATUS_BADGE[listing.status]}>{listing.status}</Badge>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {listing.status !== "APPROVED" && (
                    <Button size="sm" disabled={busyId === listing.id} onClick={() => void updateListingStatus(listing.id, "APPROVED")}>Publish</Button>
                  )}
                  {listing.status === "APPROVED" && (
                    <Button size="sm" variant="outline" disabled={busyId === listing.id} onClick={() => void updateListingStatus(listing.id, "ARCHIVED")}>Archive (unpublish)</Button>
                  )}
                  {listing.status === "PENDING" && (
                    <Button size="sm" variant="outline" disabled={busyId === listing.id} onClick={() => void updateListingStatus(listing.id, "REJECTED")}>Reject</Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setDraft({
                        editingId: listing.id,
                        values: {
                          title: listing.title,
                          category: listing.category,
                          country: listing.country,
                          dealType: listing.dealType,
                          priceLabel: listing.priceLabel ?? "",
                          imageUrl: listing.imageUrl ?? "",
                          summary: listing.summary ?? "",
                        },
                      })
                    }
                  >
                    Edit
                  </Button>
                  {listing.status === "APPROVED" && (
                    <a href={`/aviation/enquiry?type=enquiry&listing=${listing.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-[#1565C0] hover:underline">
                      View enquiry link <ExternalLink className="size-3" />
                    </a>
                  )}
                </div>
              </article>
            ))
          )}
        </section>
      )}
    </div>
  );
}

function SubmissionCard({
  submission,
  busy,
  onStatus,
  onSaveNotes,
  onPublish,
}: {
  submission: Submission;
  busy: boolean;
  onStatus: (status: SubmissionStatus) => void;
  onSaveNotes: (notes: string) => void;
  onPublish: () => void;
}) {
  const [notes, setNotes] = useState(submission.adminNotes ?? "");
  const details: Array<[string, string | null]> = [
    ["Country", submission.country],
    ["Deal type", submission.dealType],
    ["Budget", submission.budgetRange],
    ["Required date", submission.requiredDate ? submission.requiredDate.slice(0, 10) : null],
  ];

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline" className="border-blue-200 bg-blue-50 text-blue-700">{REQUEST_LABELS[submission.requestType]}</Badge>
            <Badge variant="outline" className={STATUS_BADGE[submission.status]}>{submission.status}</Badge>
            <span className="text-xs text-slate-400">{formatRelativeTime(submission.createdAt)}</span>
          </div>
          <h3 className="mt-1.5 font-semibold text-[#0c244b] dark:text-white">{submission.aircraftOrService}</h3>
          <p className="text-sm text-slate-600 dark:text-slate-300">{submission.nameCompany}</p>
          <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
            <a href={`mailto:${submission.email}`} className="inline-flex items-center gap-1 hover:text-[#1565C0]"><Mail className="size-3" />{submission.email}</a>
            <a href={`tel:${submission.phone}`} className="inline-flex items-center gap-1 hover:text-[#1565C0]"><Phone className="size-3" />{submission.phone}</a>
          </p>
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
        {details.filter(([, value]) => value).map(([label, value]) => (
          <div key={label}>
            <dt className="text-slate-400">{label}</dt>
            <dd className="font-medium text-slate-700 dark:text-slate-200">{value}</dd>
          </div>
        ))}
      </dl>

      {submission.listing && (
        <p className="mt-2 text-xs text-slate-600">Enquiry about listing: <strong>{submission.listing.title}</strong> ({submission.listing.status})</p>
      )}
      {submission.message && <p className="mt-2 whitespace-pre-wrap rounded-lg bg-slate-50 p-2.5 text-sm text-slate-700 dark:bg-slate-950 dark:text-slate-300">{submission.message}</p>}
      {submission.documentUrls.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {submission.documentUrls.map((url, index) => (
            <li key={url}>
              <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs text-[#1565C0] hover:bg-blue-50 dark:border-slate-700">
                <FileText className="size-3" /> {submission.documentNames[index] ?? `Document ${index + 1}`}
              </a>
            </li>
          ))}
        </ul>
      )}
      {submission.emailDeliveryError && <p className="mt-2 text-xs text-amber-700">Email: {submission.emailDeliveryError}</p>}
      {submission.publishedListing && (
        <p className="mt-2 text-xs text-emerald-700">Published as listing &ldquo;{submission.publishedListing.title}&rdquo; ({submission.publishedListing.status})</p>
      )}

      <label className="mt-3 block text-xs font-medium text-slate-600">
        Internal notes
        <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={2} maxLength={5000} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
      </label>

      <div className="mt-3 flex flex-wrap gap-2">
        {submission.requestType === "LISTING" && !submission.publishedListing && (
          <Button size="sm" disabled={busy} onClick={onPublish}>Approve &amp; publish listing</Button>
        )}
        {submission.status !== "APPROVED" && (
          <Button size="sm" variant={submission.requestType === "LISTING" ? "outline" : "default"} disabled={busy} onClick={() => onStatus("APPROVED")}>Approve</Button>
        )}
        {submission.status !== "REJECTED" && <Button size="sm" variant="outline" disabled={busy} onClick={() => onStatus("REJECTED")}>Reject</Button>}
        {submission.status !== "CLOSED" && <Button size="sm" variant="outline" disabled={busy} onClick={() => onStatus("CLOSED")}>Close</Button>}
        {submission.status !== "PENDING" && <Button size="sm" variant="ghost" disabled={busy} onClick={() => onStatus("PENDING")}>Reopen</Button>}
        <Button size="sm" variant="ghost" disabled={busy || notes === (submission.adminNotes ?? "")} onClick={() => onSaveNotes(notes)}>Save notes</Button>
      </div>
    </article>
  );
}

function DraftInput({ label, value, onChange, required }: { label: string; value: string; onChange: (value: string) => void; required?: boolean }) {
  return (
    <label className="block text-xs font-medium text-slate-600">
      {label}
      <input value={value} required={required} onChange={(event) => onChange(event.target.value)} className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950" />
    </label>
  );
}

function DraftSelect({ label, value, options, onChange }: { label: string; value: string; options: Array<readonly [string, string]>; onChange: (value: string) => void }) {
  return (
    <label className="block text-xs font-medium text-slate-600">
      {label}
      <select value={value} required onChange={(event) => onChange(event.target.value)} className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950">
        <option value="">Select…</option>
        {options.map(([optionValue, optionLabel]) => <option key={optionValue} value={optionValue}>{optionLabel}</option>)}
      </select>
    </label>
  );
}
