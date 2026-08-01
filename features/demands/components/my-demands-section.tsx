"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Megaphone,
  Loader2,
  Clock,
  Users,
  Check,
  X,
  Phone,
  Mail,
  Building2,
  BadgeCheck,
  Plus,
  LockKeyhole,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { formatRelativeTime } from "@/lib/format-relative-time";
import { PostDemandModal } from "./post-demand-modal";

type DemandStatus = "PENDING_REVIEW" | "APPROVED" | "REJECTED" | "CLOSED" | "EXPIRED";
type RequestStatus = "PENDING" | "ACCEPTED" | "DECLINED";

interface ContactRequestItem {
  id: string;
  status: RequestStatus;
  message: string | null;
  createdAt: string;
  company: {
    id: string;
    displayName: string;
    legalName: string;
    location: string | null;
    verified: boolean;
    phone: string | null;
    email: string | null;
  };
}

interface MyDemand {
  id: string;
  title: string;
  description: string;
  quantity: string;
  budget: string | null;
  destination: string | null;
  track: string;
  status: DemandStatus;
  moderationNote: string | null;
  createdAt: string;
  expiresAt: string;
  isExpired: boolean;
  maxResponders: number;
  responderCount: number;
  pendingCount: number;
  contactRequests: ContactRequestItem[];
}

const STATUS_META: Record<DemandStatus, { label: string; className: string }> = {
  PENDING_REVIEW: { label: "Awaiting review", className: "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300" },
  APPROVED: { label: "Live", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300" },
  REJECTED: { label: "Not published", className: "bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300" },
  CLOSED: { label: "Closed", className: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
  EXPIRED: { label: "Expired", className: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
};

export function MyDemandsSection({ canPostRequests }: { canPostRequests: boolean }) {
  const [demands, setDemands] = useState<MyDemand[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);

  const openPostRequest = () => {
    if (!canPostRequests) {
      toast({
        title: "Buying request access is not active",
        description: "Choose a buyer package that includes Post buying requests.",
      });
      window.location.assign("/packages?audience=BUYER&track=INTERNATIONAL_B2B");
      return;
    }
    setModalOpen(true);
  };

  const fetchDemands = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/demands/mine");
      const data = await res.json();
      if (res.ok) setDemands(data.demands || []);
    } catch (err) {
      console.error("Failed to load demands:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDemands();
  }, [fetchDemands]);

  const respond = async (demandId: string, requestId: string, action: "ACCEPT" | "DECLINE") => {
    setActingId(requestId);
    try {
      const res = await fetch(`/api/demands/${demandId}/contact-requests`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast({ title: "Couldn't respond", description: data.error, variant: "destructive" });
        return;
      }
      toast({
        title: action === "ACCEPT" ? "Supplier accepted" : "Supplier declined",
        description:
          action === "ACCEPT"
            ? "They now have your contact details, and you have theirs."
            : undefined,
      });
      fetchDemands();
    } catch (err) {
      console.error("Failed to respond to supplier:", err);
    } finally {
      setActingId(null);
    }
  };

  const closeDemand = async (demandId: string) => {
    setActingId(demandId);
    try {
      const res = await fetch(`/api/demands/${demandId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CLOSE" }),
      });
      if (res.ok) {
        toast({ title: "Demand closed" });
        fetchDemands();
      }
    } catch (err) {
      console.error("Failed to close demand:", err);
    } finally {
      setActingId(null);
    }
  };

  return (
    <div
      id="my-demands"
      className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0c1726]"
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0f172a] dark:text-white">
            <Megaphone className="h-4 w-4 text-amber-500" /> My Buying Requests
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Post what you need and let verified suppliers come to you. Your contact details stay private until you
            accept someone.
          </p>
        </div>
        <Button size="sm" onClick={openPostRequest} className="shrink-0 gap-1.5">
          {canPostRequests ? <Plus className="h-3.5 w-3.5" /> : <LockKeyhole className="h-3.5 w-3.5" />}
          {canPostRequests ? "Post Buying Request" : "Unlock Buying Requests"}
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
        </div>
      ) : demands.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 py-10 text-center dark:border-slate-800">
          <Megaphone className="h-8 w-8 text-slate-300 dark:text-slate-600" />
          <p className="text-sm font-semibold text-[#0f172a] dark:text-white">No buying requests posted yet</p>
          <p className="max-w-sm text-xs text-slate-400">
            Instead of contacting suppliers one by one, describe what you need once and let them compete for your order.
          </p>
          <Button size="sm" onClick={openPostRequest} className="mt-1 gap-1.5">
            {canPostRequests ? <Plus className="h-3.5 w-3.5" /> : <LockKeyhole className="h-3.5 w-3.5" />}
            {canPostRequests ? "Post your first buying request" : "View buyer packages"}
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {demands.map((demand) => {
            const status: DemandStatus =
              demand.status === "APPROVED" && demand.isExpired ? "EXPIRED" : demand.status;
            const meta = STATUS_META[status];
            return (
              <div
                key={demand.id}
                className="rounded-xl border border-slate-100 p-3.5 dark:border-slate-800"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-[#0f172a] dark:text-white">{demand.title}</p>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${meta.className}`}>
                        {meta.label}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {demand.quantity}
                      {demand.budget ? ` · ${demand.budget}` : ""}
                      {demand.destination ? ` · ${demand.destination}` : ""}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-[10px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock className="h-2.5 w-2.5" /> {formatRelativeTime(demand.createdAt)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="h-2.5 w-2.5" /> {demand.responderCount}/{demand.maxResponders} suppliers
                      </span>
                      {demand.pendingCount > 0 && (
                        <span className="font-bold text-amber-600 dark:text-amber-400">
                          {demand.pendingCount} awaiting your decision
                        </span>
                      )}
                    </div>
                  </div>
                  {status === "APPROVED" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={actingId === demand.id}
                      onClick={() => closeDemand(demand.id)}
                      className="shrink-0 text-[11px]"
                    >
                      {actingId === demand.id ? <Loader2 className="h-3 w-3 animate-spin" /> : "Close"}
                    </Button>
                  )}
                </div>

                {demand.moderationNote && status === "REJECTED" && (
                  <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-[11px] text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                    {demand.moderationNote}
                  </p>
                )}

                {demand.contactRequests.length > 0 && (
                  <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    {demand.contactRequests.map((request) => (
                      <div
                        key={request.id}
                        className="flex flex-col gap-2 rounded-lg bg-slate-50 p-2.5 dark:bg-slate-900/50 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 dark:bg-slate-800">
                            <Building2 className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="flex items-center gap-1 truncate text-xs font-bold text-[#0f172a] dark:text-white">
                              {request.company.displayName}
                              {request.company.verified && <BadgeCheck className="h-3 w-3 text-emerald-500" />}
                            </p>
                            {request.message && (
                              <p className="truncate text-[10px] italic text-slate-500">&ldquo;{request.message}&rdquo;</p>
                            )}
                            {request.status === "ACCEPTED" ? (
                              <div className="flex flex-wrap items-center gap-x-3 text-[10px] text-slate-500 dark:text-slate-400">
                                {request.company.phone && (
                                  <a href={`tel:${request.company.phone}`} className="flex items-center gap-1 hover:underline">
                                    <Phone className="h-2.5 w-2.5" /> {request.company.phone}
                                  </a>
                                )}
                                {request.company.email && (
                                  <a href={`mailto:${request.company.email}`} className="flex items-center gap-1 hover:underline">
                                    <Mail className="h-2.5 w-2.5" /> {request.company.email}
                                  </a>
                                )}
                              </div>
                            ) : (
                              <p className="text-[10px] text-slate-400">
                                {request.company.location || "Location not stated"}
                              </p>
                            )}
                          </div>
                        </div>

                        {request.status === "PENDING" ? (
                          <div className="flex shrink-0 gap-1.5">
                            <Button
                              size="sm"
                              disabled={actingId === request.id}
                              onClick={() => respond(demand.id, request.id, "ACCEPT")}
                              className="h-7 gap-1 px-2.5 text-[11px]"
                            >
                              {actingId === request.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                              Accept
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={actingId === request.id}
                              onClick={() => respond(demand.id, request.id, "DECLINE")}
                              className="h-7 gap-1 px-2.5 text-[11px]"
                            >
                              <X className="h-3 w-3" /> Decline
                            </Button>
                          </div>
                        ) : (
                          <Badge
                            variant="outline"
                            className={`shrink-0 text-[10px] ${
                              request.status === "ACCEPTED" ? "border-emerald-300 text-emerald-700" : "text-slate-500"
                            }`}
                          >
                            {request.status === "ACCEPTED" ? "Connected" : "Declined"}
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <PostDemandModal isOpen={canPostRequests && modalOpen} onClose={() => setModalOpen(false)} onPosted={fetchDemands} />
    </div>
  );
}
