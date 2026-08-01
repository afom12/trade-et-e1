"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, MessageSquare, Send, ChevronDown, Info, LockKeyhole, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useLivePoll } from "@/features/leads/hooks/use-live-poll";

type AuthorType = "BUYER" | "SELLER" | "ADMIN";

interface ThreadReply {
  id: string;
  authorType: AuthorType;
  body: string;
  createdAt: string;
  authorUser: { id: string; name: string } | null;
  authorCompany: { id: string; displayName: string } | null;
  /** True while a locally-sent message is awaiting server acknowledgement. */
  pending?: boolean;
}

interface LeadThreadProps {
  leadId: string;
  /** Reply count from the parent list, so the collapsed row can show it without fetching. */
  replyCount?: number;
  unreadCount?: number;
  /** Called after a successful send, or when new incoming messages arrive. */
  onReplied?: () => void;
  /** Keeps the thread open when it is hosted inside a dedicated conversation drawer. */
  alwaysOpen?: boolean;
  /** Removes the small inline disclosure button when another control opens the thread. */
  hideTrigger?: boolean;
  /** Lets a drawer provide the surrounding panel instead of nesting another card. */
  bare?: boolean;
  upgradeHref?: string;
}

const AUTHOR_LABEL: Record<AuthorType, string> = {
  BUYER: "Buyer",
  SELLER: "Supplier",
  ADMIN: "TradeEthiopia",
};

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

/**
 * Conversation thread for a single lead.
 *
 * While open it short-polls for new messages, so buyer and supplier can hold a
 * back-and-forth without either side reloading. The app has no WebSocket/SSE
 * layer and runs on serverless functions where long-lived connections are
 * unreliable, so polling — paused whenever the tab is hidden — is the dependable
 * way to keep this current.
 */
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

  const scrollRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  // Only auto-scroll when the reader is already at the bottom — jumping the
  // view while they're reading earlier messages is worse than a missed scroll.
  const pinnedToBottom = useRef(true);
  const knownIds = useRef<Set<string>>(new Set());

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

        // Detect messages from the other party that we haven't seen yet, so the
        // parent list can refresh its unread badges.
        const hadSeenAny = knownIds.current.size > 0;
        const freshFromOthers = incoming.filter(
          (r) => !knownIds.current.has(r.id) && r.authorType !== data.role
        );
        incoming.forEach((r) => knownIds.current.add(r.id));

        setReplies((prev) => {
          // Keep optimistic messages the server hasn't echoed back yet.
          const serverIds = new Set(incoming.map((r) => r.id));
          const stillPending = prev.filter((r) => r.pending && !serverIds.has(r.id));
          return [...incoming, ...stillPending];
        });

        setLoaded(true);
        if (hadSeenAny && freshFromOthers.length > 0) onReplied?.();
      } catch (err) {
        console.error("Failed to load lead thread:", err);
        if (!opts?.silent) toast({ title: "Couldn't load the conversation", variant: "destructive" });
      } finally {
        if (!opts?.silent) setLoading(false);
      }
    },
    [leadId, toast, onReplied]
  );

  const isOpen = alwaysOpen || open;

  useEffect(() => {
    if (isOpen && !loaded) void fetchThread();
  }, [isOpen, loaded, fetchThread]);

  // Live only while the thread is actually expanded.
  useLivePoll(() => fetchThread({ silent: true }), 5000, isOpen);

  useEffect(() => {
    if (isOpen && pinnedToBottom.current) endRef.current?.scrollIntoView({ block: "nearest" });
  }, [isOpen, replies.length]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    pinnedToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
  };

  const handleSend = async () => {
    const body = draft.trim();
    if (!body || sending || !viewerRole) return;

    // Show the message immediately; reconcile with the server's copy on success.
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
    setDraft("");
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
        setDraft(body); // hand the text back rather than losing what they typed
        toast({
          title: "Message not sent",
          description: data?.error || "Please try again.",
          variant: "destructive",
        });
        return;
      }

      knownIds.current.add(data.reply.id);
      setReplies((prev) => prev.map((r) => (r.id === optimistic.id ? data.reply : r)));
      onReplied?.();
    } catch (err) {
      console.error("Failed to send reply:", err);
      setReplies((prev) => prev.filter((r) => r.id !== optimistic.id));
      setDraft(body);
      toast({
        title: "Message not sent",
        description: "Please check your connection and try again.",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  // Group consecutive messages under a single date separator.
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

  // Once opened, the server has marked incoming messages read — don't keep
  // showing the badge from the parent's now-stale count.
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
              <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
            </div>
          ) : (
            <>
              {replies.length === 0 ? (
                <p className="py-3 text-center text-xs text-slate-400">
                  No messages yet — start the conversation below.
                </p>
              ) : (
                <div
                  ref={scrollRef}
                  onScroll={handleScroll}
                  className={cn("max-h-72 space-y-3 overflow-y-auto pr-1", bare && "max-h-none min-h-0 flex-1 px-4 py-3")}
                >
                  {grouped.map((group) => (
                    <div key={group.label} className="space-y-2">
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
                        return (
                          <div
                            key={reply.id}
                            className={cn("flex flex-col", isMine ? "items-end" : "items-start")}
                          >
                            <div
                              className={cn(
                                "max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed",
                                isMine
                                  ? "rounded-br-md bg-emerald-600 text-white"
                                  : "rounded-bl-md bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-white/10",
                                reply.pending && "opacity-70"
                              )}
                            >
                              <p className="whitespace-pre-wrap break-words">{reply.body}</p>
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

              {canReply ? (
                <div className="mt-3 flex items-end gap-2">
                  <textarea
                    rows={2}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        void handleSend();
                      }
                    }}
                    placeholder="Write a reply…  (Enter to send, Shift+Enter for a new line)"
                    className="max-h-32 flex-1 resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-emerald-400 dark:border-white/10 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={handleSend}
                    disabled={sending || !draft.trim()}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white transition hover:bg-emerald-700 disabled:opacity-40"
                    aria-label="Send reply"
                  >
                    {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </button>
                </div>
              ) : (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300/60 bg-amber-50 px-3 py-2 text-[11px] text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    {replyBlockCode === "BUYER_MESSAGE_ACCESS_REQUIRED"
                      ? "Supplier messaging is not included in your active buyer package for this marketplace."
                      : replyBlockCode === "SELLER_MESSAGE_ACCESS_REQUIRED"
                        ? "Messaging is safely locked because your seller package does not include active messaging access."
                      : "This buyer submitted without an email address, so replies can't reach them here. Please contact them by phone instead."}
                  </span>
                  {replyBlockCode === "SELLER_MESSAGE_ACCESS_REQUIRED" && upgradeHref && (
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
    </div>
  );
}
