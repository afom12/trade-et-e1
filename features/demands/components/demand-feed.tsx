"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Megaphone, Send, MapPin, Users, Lock, CheckCircle2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { formatRelativeTime } from "@/lib/format-relative-time";

export interface PublicDemand {
  id: string;
  title: string;
  description: string;
  category: string | null;
  quantity: string;
  budget: string | null;
  destination: string | null;
  track: string;
  createdAt: string;
  expiresAt: string;
  buyerLabel: string;
  responderCount: number;
  maxResponders: number;
  acceptingResponses: boolean;
}

interface DemandFeedProps {
  track?: "international_b2b" | "local_ecommerce";
  limit?: number;
  onPostDemand: () => void;
  initialDemands?: PublicDemand[];
}

/**
 * Live buyer demands. Contact details are never in this payload — the API
 * strips them, and a supplier gets them only after the buyer accepts.
 */
export function DemandFeed({ track = "international_b2b", limit = 6, onPostDemand, initialDemands }: DemandFeedProps) {
  const [demands, setDemands] = useState<PublicDemand[]>(initialDemands ?? []);
  const [loading, setLoading] = useState(initialDemands === undefined);
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [requestedIds, setRequestedIds] = useState<Set<string>>(new Set());

  const fetchDemands = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/demands?track=${track}&limit=${limit}`);
      const data = await res.json();
      if (res.ok) setDemands(data.demands || []);
    } catch (err) {
      console.error("Failed to load buyer demands:", err);
    } finally {
      setLoading(false);
    }
  }, [track, limit]);

  useEffect(() => {
    if (initialDemands && initialDemands.length > 0) {
      setDemands(initialDemands);
      setLoading(false);
      return;
    }
    fetchDemands();
  }, [fetchDemands, initialDemands]);

  const handleRespond = async (demand: PublicDemand) => {
    setRespondingId(demand.id);
    try {
      const res = await fetch(`/api/demands/${demand.id}/contact-requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        window.location.href = `/sign-in?callbackUrl=${encodeURIComponent(window.location.pathname)}`;
        return;
      }
      if (!res.ok) {
        toast({
          title:
            data.code === "NO_LEAD_ACCESS"
              ? "Package required"
              : data.code === "ALREADY_REQUESTED"
                ? "Already requested"
                : "Couldn't send request",
          description: data.error,
          variant: data.code === "ALREADY_REQUESTED" ? "default" : "destructive",
        });
        if (data.code === "ALREADY_REQUESTED") {
          setRequestedIds((prev) => new Set(prev).add(demand.id));
        }
        return;
      }

      setRequestedIds((prev) => new Set(prev).add(demand.id));
      toast({
        title: "Request sent",
        description: "The buyer has been notified. You'll get their contact details if they accept.",
      });
      fetchDemands();
    } catch (err) {
      console.error("Failed to respond to demand:", err);
      toast({ title: "Couldn't send request", description: "Please try again.", variant: "destructive" });
    } finally {
      setRespondingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="h-5 w-5 animate-spin text-[#0d9488]" />
      </div>
    );
  }

  if (demands.length === 0) {
    return (
      <div className="space-y-3">
        <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 py-8 text-center">
          <Megaphone className="h-7 w-7 text-slate-300" />
          <p className="text-xs font-semibold text-slate-700">No open demands right now</p>
          <p className="max-w-[15rem] text-[11px] text-slate-400">
            Buyer requests appear here once posted and reviewed.
          </p>
        </div>
        <button
          type="button"
          onClick={onPostDemand}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0d9488] py-2.5 text-xs font-extrabold text-white shadow-md transition-all hover:bg-[#0f766e] active:scale-95"
        >
          Post Your Buying Demand 🚀
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Scrollable demands list container (hidden scrollbar, smooth scrolling) */}
      <div className="scrollbar-none max-h-[340px] sm:max-h-[380px] overflow-y-auto overscroll-contain space-y-2.5 touch-pan-y">
        {demands.map((demand) => {
          const requested = requestedIds.has(demand.id);
          const full = !demand.acceptingResponses;
          return (
            <div
              key={demand.id}
              className="group relative space-y-2.5 rounded-2xl border border-slate-200/90 bg-slate-50/80 p-2.5 sm:p-3 shadow-2xs transition-all duration-200 hover:border-teal-400 hover:bg-white hover:shadow-xs"
            >
              <div className="flex items-start gap-2.5">
                <div className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl bg-amber-100/90 text-amber-700 shadow-2xs">
                  <Megaphone className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="truncate text-xs font-extrabold text-slate-900 transition group-hover:text-[#0d9488]">
                    {demand.title}
                  </h4>
                  <div className="text-[10px] font-medium text-slate-500 mt-0.5">
                    Req: <strong className="font-bold text-slate-800">{demand.quantity}</strong>
                    {demand.budget ? (
                      <span className="text-emerald-700 font-semibold">{` · ${demand.budget}`}</span>
                    ) : null}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[9.5px] font-medium text-slate-400">
                    <span className="flex items-center gap-1 truncate max-w-[65%]">
                      <MapPin className="h-2.5 w-2.5 shrink-0 text-slate-400" />
                      <span className="truncate">{demand.destination || "Destination flexible"}</span>
                    </span>
                    <span className="whitespace-nowrap">{formatRelativeTime(demand.createdAt)}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100/90 pt-1.5 text-[9.5px] font-semibold text-slate-500">
                <span className="truncate flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span className="truncate text-slate-600">{demand.buyerLabel}</span>
                </span>
                <span className="flex items-center gap-1 rounded-md bg-slate-100/90 px-1.5 py-0.5 text-slate-600 font-bold shrink-0">
                  <Users className="h-2.5 w-2.5" />
                  {demand.responderCount}/{demand.maxResponders}
                </span>
              </div>

              <button
                type="button"
                disabled={requested || full || respondingId === demand.id}
                onClick={() => handleRespond(demand)}
                className={`flex h-8 sm:h-8.5 w-full items-center justify-center gap-1.5 rounded-xl text-[11px] font-bold shadow-2xs transition duration-150 active:scale-[0.98] ${
                  requested
                    ? "bg-emerald-600 text-white"
                    : full
                      ? "cursor-not-allowed bg-slate-200 text-slate-500"
                      : "bg-[#0c244b] text-white hover:bg-[#0d9488] shadow-2xs hover:shadow-xs"
                }`}
              >
                {respondingId === demand.id ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : requested ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : full ? (
                  <Lock className="h-3 w-3" />
                ) : (
                  <Send className="h-3 w-3 text-teal-300" />
                )}
                <span>
                  {requested ? "Request sent" : full ? "Buyer inbox full" : "Request Buyer Contact"}
                </span>
              </button>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onPostDemand}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0d9488] py-2.5 text-xs font-extrabold text-white shadow-sm transition-all hover:bg-[#0f766e] hover:shadow-md active:scale-[0.98]"
      >
        Post Your Buying Demand 🚀
      </button>
    </div>
  );
}
