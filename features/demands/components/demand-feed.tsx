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
    if (initialDemands !== undefined) return;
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
      <div className="space-y-3">
        {demands.map((demand) => {
          const requested = requestedIds.has(demand.id);
          const full = !demand.acceptingResponses;
          return (
            <div
              key={demand.id}
              className="group relative space-y-2 rounded-2xl border border-slate-200/80 bg-slate-50 p-3 shadow-2xs transition duration-200 hover:border-teal-400 hover:bg-white"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <Megaphone className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="truncate text-xs font-extrabold text-slate-900 transition group-hover:text-[#0d9488]">
                    {demand.title}
                  </h4>
                  <div className="text-[10px] font-medium text-slate-500">
                    Req: <strong className="text-slate-700">{demand.quantity}</strong>
                    {demand.budget ? ` · ${demand.budget}` : ""}
                  </div>
                  <div className="flex items-center justify-between text-[9.5px] font-medium text-slate-400">
                    <span className="flex items-center gap-0.5 truncate">
                      <MapPin className="h-2.5 w-2.5" /> {demand.destination || "Destination flexible"}
                    </span>
                    <span>{formatRelativeTime(demand.createdAt)}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-[9.5px] font-semibold text-slate-400">
                <span className="truncate">{demand.buyerLabel}</span>
                <span className="flex items-center gap-1">
                  <Users className="h-2.5 w-2.5" />
                  {demand.responderCount}/{demand.maxResponders}
                </span>
              </div>

              <button
                type="button"
                disabled={requested || full || respondingId === demand.id}
                onClick={() => handleRespond(demand)}
                className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-1.5 text-[11px] font-bold shadow-2xs transition active:scale-95 ${
                  requested
                    ? "bg-emerald-600 text-white"
                    : full
                      ? "cursor-not-allowed bg-slate-200 text-slate-500"
                      : "bg-[#0c244b] text-white hover:bg-[#0d9488]"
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
        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0d9488] py-2.5 text-xs font-extrabold text-white shadow-md transition-all hover:bg-[#0f766e] active:scale-95"
      >
        Post Your Buying Demand 🚀
      </button>
    </div>
  );
}
