"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Loader2,
  MessageSquare,
  Send,
  ChevronDown,
  Info,
  LockKeyhole,
  ArrowRight,
  Tag,
  CheckCircle2,
  Ship,
  Clock,
  RotateCcw,
  X,
  FileCheck2,
} from "lucide-react";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useLivePoll } from "@/features/leads/hooks/use-live-poll";
import { getConversationReplyBlockMessage } from "@/lib/conversation-reply-block";
import {
  serializeQuotation,
  type QuotationData,
} from "@/features/leads/lib/quotation-card";
import { trustedQuotation, withoutQuotationMarker } from "@/features/leads/lib/quotation-policy";

type AuthorType = "BUYER" | "SELLER" | "ADMIN";

interface ThreadReply {
  id: string;
  authorType: AuthorType;
  body: string;
  createdAt: string;
  authorUser: { id: string; name: string } | null;
  authorCompany: { id: string; displayName: string } | null;
  pending?: boolean;
}

interface LeadThreadProps {
  leadId: string;
  replyCount?: number;
  unreadCount?: number;
  onReplied?: () => void;
  alwaysOpen?: boolean;
  hideTrigger?: boolean;
  bare?: boolean;
  upgradeHref?: string;
}

const AUTHOR_LABEL: Record<AuthorType, string> = {
  BUYER: "Buyer",
  SELLER: "Supplier",
  ADMIN: "TradeEthiopia",
};

const INCOTERMS = [
  "FOB Djibouti Port",
  "CIF Destination",
  "CFR Port",
  "EXW (Factory / Warehouse)",
  "Local Delivery",
];

const UNITS = ["kg", "Metric Ton", "Bag (60kg)", "Quintal (100kg)", "Unit", "Carton"];

function dayLabel(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (sameDay(date, today)) return "Today";
  if (sameDay(date, yesterday)) return "Yesterday";
  return date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

function clockTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

export function LeadThread({
  leadId,
  replyCount = 0,
  unreadCount = 0,
  onReplied,
  alwaysOpen = false,
  hideTrigger = false,
  bare = false,
  upgradeHref,
}: LeadThreadProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [replies, setReplies] = useState<ThreadReply[]>([]);
  const [viewerRole, setViewerRole] = useState<AuthorType | null>(null);
  const [canReply, setCanReply] = useState(true);
  const [replyBlockCode, setReplyBlockCode] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [loaded, setLoaded] = useState(false);

  // Quote Modal states
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [counterModalOpen, setCounterModalOpen] = useState(false);
  const [activeQuoteForCounter, setActiveQuoteForCounter] = useState<QuotationData | null>(null);

  // Form states for creating a quote
  const [quotePrice, setQuotePrice] = useState("");
  const [quoteCurrency, setQuoteCurrency] = useState("USD");
  const [quoteUnit, setQuoteUnit] = useState("kg");
  const [quoteQty, setQuoteQty] = useState("");
  const [quoteIncoterm, setQuoteIncoterm] = useState("FOB Djibouti Port");
  const [quoteLeadDays, setQuoteLeadDays] = useState("14");
  const [quoteNotes, setQuoteNotes] = useState("");

  const scrollRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const pinnedToBottom = useRef(true);
  const knownIds = useRef<Set<string>>(new Set());
  const initialReadReported = useRef(false);

  const fetchThread = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent) setLoading(true);
      try {
        const res = await fetch(`/api/leads/${leadId}/replies`);
        const data = await res.json().catch(() => null);

        if (!res.ok) {
          if (!opts?.silent) {
            toast({
              title: "Couldn't load the conversation",
              description: data?.error || "Please try again.",
              variant: "destructive",
            });
          }
          return;
        }

        const incoming: ThreadReply[] = data.replies || [];
        setViewerRole(data.role ?? null);
        setCanReply(data.canReply !== false);
        setReplyBlockCode(data.replyBlockCode ?? null);

        const hadSeenAny = knownIds.current.size > 0;
        const freshFromOthers = incoming.filter(
          (r) => !knownIds.current.has(r.id) && r.authorType !== data.role
        );
        incoming.forEach((r) => knownIds.current.add(r.id));

        setReplies((prev) => {
          const serverIds = new Set(incoming.map((r) => r.id));
          const stillPending = prev.filter((r) => r.pending && !serverIds.has(r.id));
          return [...incoming, ...stillPending];
        });

        setLoaded(true);
        if (!initialReadReported.current && unreadCount > 0) {
          initialReadReported.current = true;
          onReplied?.();
        }
        if (hadSeenAny && freshFromOthers.length > 0) onReplied?.();
      } catch (err) {
        console.error("Failed to load lead thread:", err);
        if (!opts?.silent) toast({ title: "Couldn't load the conversation", variant: "destructive" });
      } finally {
        if (!opts?.silent) setLoading(false);
      }
    },
    [leadId, toast, onReplied, unreadCount]
  );

  const isOpen = alwaysOpen || open;

  useEffect(() => {
    if (isOpen && !loaded) void fetchThread();
  }, [isOpen, loaded, fetchThread]);

  // Two seconds keeps an active negotiation feeling immediate without holding
  // long-lived connections that are unreliable on the current serverless host.
  useLivePoll(() => fetchThread({ silent: true }), 2000, isOpen);

  useEffect(() => {
    if (isOpen && pinnedToBottom.current) endRef.current?.scrollIntoView({ block: "nearest" });
  }, [isOpen, replies.length]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    pinnedToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
  };

  const postMessage = async (body: string) => {
    if (!body.trim() || sending || !viewerRole) return;

    const optimistic: ThreadReply = {
      id: `pending-${Date.now()}`,
      authorType: viewerRole,
      body,
      createdAt: new Date().toISOString(),
      authorUser: null,
      authorCompany: null,
      pending: true,
    };

    setReplies((prev) => [...prev, optimistic]);
    pinnedToBottom.current = true;
    setSending(true);

    try {
      const res = await fetch(`/api/leads/${leadId}/replies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setReplies((prev) => prev.filter((r) => r.id !== optimistic.id));
        toast({
          title: "Message not sent",
          description: data?.error || "Please try again.",
          variant: "destructive",
        });
        return false;
      }

      knownIds.current.add(data.reply.id);
      setReplies((prev) => prev.map((r) => (r.id === optimistic.id ? data.reply : r)));
      onReplied?.();
      return true;
    } catch (err) {
      console.error("Failed to send reply:", err);
      setReplies((prev) => prev.filter((r) => r.id !== optimistic.id));
      toast({
        title: "Message not sent",
        description: "Please check your connection and try again.",
        variant: "destructive",
      });
      return false;
    } finally {
      setSending(false);
    }
  };

  const handleSendDraft = async () => {
    const body = draft.trim();
    if (!body) return;
    setDraft("");
    const ok = await postMessage(body);
    if (!ok) setDraft(body);
  };

  const handleSendFormalQuote = async () => {
    if (!quotePrice || !quoteQty) {
      toast({ title: "Please fill in price and quantity", variant: "destructive" });
      return;
    }

    const numPrice = Number(quotePrice) || 0;
    const numQty = Number(quoteQty) || 0;
    const totalEst = numPrice > 0 && numQty > 0 ? (numPrice * numQty).toLocaleString() : undefined;

    const quoteData: QuotationData = {
      type: "QUOTATION",
      quoteId: `Q-${Date.now().toString().slice(-5)}`,
      pricePerUnit: quotePrice,
      currency: quoteCurrency,
      unit: quoteUnit,
      quantity: quoteQty,
      incoterm: quoteIncoterm,
      leadTimeDays: quoteLeadDays || undefined,
      totalEstimatedValue: totalEst,
      notes: quoteNotes || undefined,
      status: "PENDING",
    };

    const payload = serializeQuotation(quoteData);
    const ok = await postMessage(payload);
    if (ok) {
      setQuoteModalOpen(false);
      setQuotePrice("");
      setQuoteQty("");
      setQuoteNotes("");
      toast({
        title: "Quotation sent",
        description: `Official offer #${quoteData.quoteId} was sent to the buyer.`,
      });
    }
  };

  const handleAcceptQuote = async (quote: QuotationData) => {
    const acceptedData: QuotationData = {
      ...quote,
      type: "ACCEPTED_OFFER",
      status: "ACCEPTED",
    };

    const payload = serializeQuotation(acceptedData);
    const ok = await postMessage(payload);
    if (ok) {
      toast({
        title: "🎉 Quotation Accepted!",
        description: `You have accepted offer #${quote.quoteId}. Deal is agreed.`,
      });
    }
  };

  const handleSendCounterOffer = async () => {
    if (!activeQuoteForCounter || !quotePrice) {
      toast({ title: "Please enter your proposed target price", variant: "destructive" });
      return;
    }

    const numPrice = Number(quotePrice) || 0;
    const numQty = Number(quoteQty || activeQuoteForCounter.quantity) || 0;
    const totalEst = numPrice > 0 && numQty > 0 ? (numPrice * numQty).toLocaleString() : undefined;

    const counterData: QuotationData = {
      type: "COUNTER_OFFER",
      quoteId: `C-${Date.now().toString().slice(-5)}`,
      pricePerUnit: quotePrice,
      currency: activeQuoteForCounter.currency,
      unit: activeQuoteForCounter.unit,
      quantity: quoteQty || activeQuoteForCounter.quantity,
      incoterm: quoteIncoterm || activeQuoteForCounter.incoterm,
      leadTimeDays: quoteLeadDays || activeQuoteForCounter.leadTimeDays,
      totalEstimatedValue: totalEst,
      notes: quoteNotes || undefined,
      status: "COUNTERED",
    };

    const payload = serializeQuotation(counterData);
    const ok = await postMessage(payload);
    if (ok) {
      setCounterModalOpen(false);
      setActiveQuoteForCounter(null);
      setQuotePrice("");
      setQuoteNotes("");
      toast({
        title: "Counter-offer sent",
        description: `Proposed counter-price sent back to supplier.`,
      });
    }
  };

  const grouped = useMemo(() => {
    const groups: Array<{ label: string; items: ThreadReply[] }> = [];
    for (const reply of replies) {
      const label = dayLabel(reply.createdAt);
      const last = groups[groups.length - 1];
      if (last && last.label === label) last.items.push(reply);
      else groups.push({ label, items: [reply] });
    }
    return groups;
  }, [replies]);

  const showUnread = !isOpen && unreadCount > 0;
  const totalShown = replies.length || replyCount;

  return (
    <div className={cn("w-full", bare && "h-full")}>
      {!hideTrigger && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
        >
          <MessageSquare className="h-3.5 w-3.5" />
          {totalShown > 0 ? `${totalShown} message${totalShown === 1 ? "" : "s"}` : "Reply"}
          {showUnread && (
            <span className="ml-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
              {unreadCount}
            </span>
          )}
          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", isOpen && "rotate-180")} />
        </button>
      )}

      {isOpen && (
        <div
          className={cn(
            "mt-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-white/10 dark:bg-white/[0.03]",
            bare && "mt-0 flex h-full min-h-0 flex-col rounded-none border-0 bg-transparent p-0 dark:bg-transparent"
          )}
        >
          {loading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
            </div>
          ) : (
            <>
              {/* Message List */}
              {replies.length === 0 ? (
                <div className={cn("py-6 text-center", bare && "flex min-h-0 flex-1 items-center justify-center")}>
                  <p className="text-xs text-slate-400">
                    No messages yet — start the negotiation below.
                  </p>
                </div>
              ) : (
                <div
                  ref={scrollRef}
                  onScroll={handleScroll}
                  className={cn("max-h-72 space-y-3 overflow-y-auto overscroll-contain pr-1", bare && "max-h-none min-h-0 flex-1 px-3 py-3 sm:px-4")}
                >
                  {grouped.map((group) => (
                    <div key={group.label} className="space-y-2.5">
                      <div className="flex justify-center">
                        <span className="rounded-full bg-slate-200/90 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-700/90 dark:text-slate-300">
                          {group.label}
                        </span>
                      </div>

                      {group.items.map((reply) => {
                        const isMine = reply.authorType === viewerRole;
                        const who =
                          reply.authorCompany?.displayName ??
                          reply.authorUser?.name ??
                          AUTHOR_LABEL[reply.authorType];

                        // Only cards from the side allowed to post them render as offers;
                        // anything else shows as plain text (quotation-policy.ts).
                        const quote = trustedQuotation(reply.body, reply.authorType);

                        if (quote) {
                          return (
                            <div
                              key={reply.id}
                              className={cn("flex flex-col my-2", isMine ? "items-end" : "items-start")}
                            >
                              <QuotationCardView
                                quote={quote}
                                isMine={isMine}
                                viewerRole={viewerRole}
                                onAccept={() => handleAcceptQuote(quote)}
                                onCounter={() => {
                                  setActiveQuoteForCounter(quote);
                                  setQuotePrice(quote.pricePerUnit);
                                  setQuoteQty(quote.quantity);
                                  setQuoteIncoterm(quote.incoterm);
                                  setCounterModalOpen(true);
                                }}
                              />
                              <span className="mt-1 px-1 text-[10px] text-slate-400 font-medium">
                                {isMine ? "You" : who} · {reply.pending ? "Sending…" : clockTime(reply.createdAt)}
                              </span>
                            </div>
                          );
                        }

                        return (
                          <div
                            key={reply.id}
                            className={cn("flex flex-col", isMine ? "items-end" : "items-start")}
                          >
                            <div
                              className={cn(
                                "max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-2xs",
                                isMine
                                  ? "rounded-br-xs bg-[#0c244b] text-white"
                                  : "rounded-bl-xs bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-white/10",
                                reply.pending && "opacity-70"
                              )}
                            >
                              <p className="whitespace-pre-wrap break-words">{withoutQuotationMarker(reply.body)}</p>
                            </div>
                            <span className="mt-0.5 px-1 text-[10px] text-slate-400">
                              {isMine ? "You" : who} ·{" "}
                              {reply.pending ? "Sending…" : clockTime(reply.createdAt)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                  <div ref={endRef} />
                </div>
              )}

              {/* Chat Input & Toolbar */}
              {canReply ? (
                <div className={cn("mt-3 space-y-2 border-t border-slate-100 bg-white pt-2.5 dark:border-slate-800 dark:bg-slate-900", bare && "mt-0 shrink-0 px-3 pb-3 sm:px-4")}>
                  {/* Action Bar for formal quotes */}
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Negotiation Channel
                    </span>

                    {viewerRole !== "BUYER" ? (
                    <button
                      type="button"
                      onClick={() => setQuoteModalOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800 transition hover:bg-teal-100 border border-teal-200/80 dark:bg-teal-950/50 dark:border-teal-800 dark:text-teal-300 active:scale-95"
                    >
                      <Tag className="h-3 w-3 text-teal-600" />
                      <span>Send Formal Quote</span>
                    </button>
                    ) : null}
                  </div>

                  <div className="flex items-end gap-2">
                    <textarea
                      rows={2}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        const usesCompactPointer = window.matchMedia("(pointer: coarse)").matches;
                        if (e.key === "Enter" && !e.shiftKey && !usesCompactPointer) {
                          e.preventDefault();
                          void handleSendDraft();
                        }
                      }}
                      enterKeyHint="send"
                      aria-label="Message"
                      placeholder="Write a message…"
                      className="max-h-28 min-h-11 flex-1 resize-none rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-base text-slate-800 outline-none placeholder:text-slate-400 focus:border-teal-500 dark:border-white/10 dark:bg-slate-900 dark:text-slate-100 sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={handleSendDraft}
                      disabled={sending || !draft.trim()}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white transition hover:bg-teal-700 disabled:opacity-40 active:scale-95"
                      aria-label="Send reply"
                    >
                      {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300/60 bg-amber-50 px-3 py-2 text-[11px] text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{getConversationReplyBlockMessage(replyBlockCode)}</span>
                  {(replyBlockCode === "SELLER_MESSAGE_ACCESS_REQUIRED" ||
                    replyBlockCode === "BUYER_MESSAGE_ACCESS_REQUIRED") && upgradeHref && (
                    <Link
                      href={upgradeHref}
                      className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1.5 font-bold text-white hover:bg-amber-700"
                    >
                      <LockKeyhole className="h-3 w-3" />
                      Upgrade
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ── Modal: Send Formal Quotation ── */}
      {quoteModalOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 dark:bg-[#0c1425] dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/50">
                  <Tag className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Send Formal Quotation
                  </h4>
                  <p className="text-[10.5px] text-slate-400">
                    Official price offer card for this inquiry.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQuoteModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {/* Price & Unit */}
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-1">
                  <label className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300">Currency</label>
                  <select
                    value={quoteCurrency}
                    onChange={(e) => setQuoteCurrency(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-bold text-slate-800 dark:bg-slate-900 dark:border-slate-700 dark:text-white"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="ETB">ETB (Birr)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </div>

                <div className="col-span-1">
                  <label className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300">Price / Unit *</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="e.g. 2.45"
                    value={quotePrice}
                    onChange={(e) => setQuotePrice(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-bold text-slate-800 dark:bg-slate-900 dark:border-slate-700 dark:text-white"
                  />
                </div>

                <div className="col-span-1">
                  <label className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300">Unit</label>
                  <select
                    value={quoteUnit}
                    onChange={(e) => setQuoteUnit(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2 py-1.5 font-bold text-slate-800 dark:bg-slate-900 dark:border-slate-700 dark:text-white"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Quantity & Incoterm */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300">Quantity / MOQ *</label>
                  <input
                    type="text"
                    placeholder="e.g. 500"
                    value={quoteQty}
                    onChange={(e) => setQuoteQty(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-bold text-slate-800 dark:bg-slate-900 dark:border-slate-700 dark:text-white"
                  />
                </div>

                <div>
                  <label className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300">Incoterm / Terms</label>
                  <select
                    value={quoteIncoterm}
                    onChange={(e) => setQuoteIncoterm(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2 py-1.5 font-bold text-slate-800 dark:bg-slate-900 dark:border-slate-700 dark:text-white"
                  >
                    {INCOTERMS.map((i) => (
                      <option key={i} value={i}>{i}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Lead time & Notes */}
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-1">
                  <label className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300">Lead Time</label>
                  <input
                    type="number"
                    placeholder="Days (14)"
                    value={quoteLeadDays}
                    onChange={(e) => setQuoteLeadDays(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-bold text-slate-800 dark:bg-slate-900 dark:border-slate-700 dark:text-white"
                  />
                </div>

                <div className="col-span-2">
                  <label className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300">Quality / Notes</label>
                  <input
                    type="text"
                    placeholder="e.g. Grade 1 washed, bagged"
                    value={quoteNotes}
                    onChange={(e) => setQuoteNotes(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-800 dark:bg-slate-900 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>

              {/* Total Calculation Preview */}
              {Number(quotePrice) > 0 && Number(quoteQty) > 0 && (
                <div className="rounded-xl bg-teal-50/80 p-2.5 border border-teal-200/80 dark:bg-teal-950/40 dark:border-teal-800 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-teal-900 dark:text-teal-300">Total Est. Contract Value:</span>
                  <span className="text-sm font-black text-teal-800 dark:text-teal-200">
                    {((Number(quotePrice) || 0) * (Number(quoteQty) || 0)).toLocaleString()} {quoteCurrency}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setQuoteModalOpen(false)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSendFormalQuote}
                disabled={sending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 px-4 py-1.5 text-xs font-bold text-white shadow-xs active:scale-95"
              >
                {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Tag className="h-3.5 w-3.5" />}
                Send Official Quote
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal: Counter-Offer ── */}
      {counterModalOpen && activeQuoteForCounter && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 dark:bg-[#0c1425] dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/50">
                  <RotateCcw className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Propose Counter-Offer
                  </h4>
                  <p className="text-[10.5px] text-slate-400">
                    Counter for Quote #{activeQuoteForCounter.quoteId}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCounterModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300">
                  Proposed Target Price ({activeQuoteForCounter.currency} / {activeQuoteForCounter.unit}) *
                </label>
                <input
                  type="number"
                  step="any"
                  value={quotePrice}
                  onChange={(e) => setQuotePrice(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-bold text-slate-800 dark:bg-slate-900 dark:border-slate-700 dark:text-white"
                />
              </div>

              <div>
                <label className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300">
                  Note to Supplier (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Can accept $2.35/kg if shipped within 10 days."
                  value={quoteNotes}
                  onChange={(e) => setQuoteNotes(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 dark:bg-slate-900 dark:border-slate-700 dark:text-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setCounterModalOpen(false)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSendCounterOffer}
                disabled={sending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 px-4 py-1.5 text-xs font-bold text-white shadow-xs active:scale-95"
              >
                {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
                Send Counter-Price
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function QuotationCardView({
  quote,
  isMine,
  viewerRole,
  onAccept,
  onCounter,
}: {
  quote: QuotationData;
  isMine: boolean;
  viewerRole: AuthorType | null;
  onAccept: () => void;
  onCounter: () => void;
}) {
  const isAccepted = quote.type === "ACCEPTED_OFFER" || quote.status === "ACCEPTED";
  const isCounter = quote.type === "COUNTER_OFFER";

  return (
    <div
      className={cn(
        "w-full max-w-md rounded-2xl border p-3.5 shadow-sm transition-all",
        isAccepted
          ? "border-emerald-300 bg-emerald-50/90 text-emerald-950 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-100"
          : isCounter
            ? "border-amber-300 bg-amber-50/80 text-slate-900 dark:bg-amber-950/30 dark:border-amber-800 dark:text-slate-100"
            : "border-teal-200 bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:border-teal-900/60 dark:text-white"
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-2 border-slate-100 dark:border-white/10">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "flex h-7 w-7 items-center justify-center rounded-lg text-xs",
              isAccepted
                ? "bg-emerald-500 text-white"
                : isCounter
                  ? "bg-amber-500 text-white"
                  : "bg-teal-600 text-white"
            )}
          >
            {isAccepted ? <FileCheck2 className="h-4 w-4" /> : <Tag className="h-3.5 w-3.5" />}
          </div>
          <div>
            <p className="text-xs font-black tracking-tight flex items-center gap-1.5">
              {isAccepted
                ? "Deal Agreed / Quote Accepted"
                : isCounter
                  ? "Buyer Counter-Offer"
                  : "Official Quotation Offer"}
            </p>
            <p className="text-[9.5px] font-mono font-bold text-slate-400">
              #{quote.quoteId}
            </p>
          </div>
        </div>

        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider border",
            isAccepted
              ? "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900/50 dark:text-emerald-300"
              : isCounter
                ? "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/50 dark:text-amber-300"
                : "bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950 dark:text-teal-300"
          )}
        >
          {isAccepted ? "Agreed Deal" : isCounter ? "Counter-Price" : "Pending Review"}
        </span>
      </div>

      {/* Pricing Matrix */}
      <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-xl bg-slate-50 p-2 border border-slate-100 dark:bg-white/5 dark:border-white/5">
          <span className="text-[9.5px] font-bold text-slate-400">Unit Price</span>
          <p className="text-sm font-black text-[#0c244b] dark:text-teal-300">
            {quote.pricePerUnit} {quote.currency}{" "}
            <span className="text-[10px] font-normal text-slate-500">/ {quote.unit}</span>
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 p-2 border border-slate-100 dark:bg-white/5 dark:border-white/5">
          <span className="text-[9.5px] font-bold text-slate-400">Quantity / MOQ</span>
          <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
            {quote.quantity} {quote.unit}s
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 p-2 border border-slate-100 dark:bg-white/5 dark:border-white/5">
          <span className="text-[9.5px] font-bold text-slate-400 flex items-center gap-1">
            <Ship className="h-2.5 w-2.5" /> Shipping Term
          </span>
          <p className="text-[11px] font-bold text-slate-800 dark:text-slate-200 truncate">
            {quote.incoterm}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 p-2 border border-slate-100 dark:bg-white/5 dark:border-white/5">
          <span className="text-[9.5px] font-bold text-slate-400 flex items-center gap-1">
            <Clock className="h-2.5 w-2.5" /> Lead Time
          </span>
          <p className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
            {quote.leadTimeDays ? `${quote.leadTimeDays} Days Delivery` : "Standard Delivery"}
          </p>
        </div>
      </div>

      {quote.totalEstimatedValue && (
        <div className="mt-2 flex items-center justify-between rounded-xl bg-slate-100/80 px-2.5 py-1.5 text-xs dark:bg-white/10">
          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Estimated Total Value:</span>
          <span className="text-xs font-black text-slate-900 dark:text-white">
            {quote.totalEstimatedValue} {quote.currency}
          </span>
        </div>
      )}

      {quote.notes && (
        <p className="mt-2 text-[10.5px] text-slate-600 dark:text-slate-300 italic bg-white/60 dark:bg-black/20 p-1.5 rounded-lg">
          &ldquo;{quote.notes}&rdquo;
        </p>
      )}

      {/* 1-Click Interactive Actions */}
      {!isAccepted && (
        <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-2.5 dark:border-white/10">
          {viewerRole === "BUYER" && quote.type === "QUOTATION" && !isMine ? (
            <>
              <button
                type="button"
                onClick={onAccept}
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 py-1.5 text-xs font-bold text-white shadow-2xs transition active:scale-95"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Accept Offer</span>
              </button>

              <button
                type="button"
                onClick={onCounter}
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 py-1.5 text-xs font-bold text-amber-800 transition dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-300 active:scale-95"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Counter-Price</span>
              </button>
            </>
          ) : (
            <div className="w-full text-center text-[10.5px] font-semibold text-slate-400">
              {isCounter
                ? isMine
                  ? "Counter-offer sent to the supplier"
                  : "Buyer's counter-offer: reply with a revised quotation"
                : isMine
                  ? "Quotation awaiting buyer review"
                  : "Buyer is reviewing this offer"}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
