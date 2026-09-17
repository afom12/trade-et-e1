"use client";

import { useState } from "react";
import { CheckCircle2, Ellipsis, History, Loader2, Mail, Pin, PinOff, Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "@/hooks/use-toast";

type LeadRowActionsProps = {
  leadId: string;
  leadName: string;
  leadEmail?: string | null;
  status: string;
  pinned: boolean;
  onStatusChange: (id: string, status: string) => void;
  onPinnedChange: (id: string, pinned: boolean) => void;
  onDeleted: (id: string) => void;
};

export function LeadRowActions({
  leadId,
  leadName,
  leadEmail,
  status,
  pinned,
  onStatusChange,
  onPinnedChange,
  onDeleted,
}: LeadRowActionsProps) {
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyMessage, setReplyMessage] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [isTogglingPin, setIsTogglingPin] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyReason, setHistoryReason] = useState("");
  const [historyReplies, setHistoryReplies] = useState<Array<{ id: string; body: string; authorType: string; createdAt: string }>>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  async function handleReviewHistory() {
    setIsLoadingHistory(true);
    try {
      const res = await fetch(`/api/admin/conversations/${leadId}/history`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: historyReason }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || "History review failed.");
      setHistoryReplies(payload.conversation?.replies || []);
    } catch (err) {
      toast({ title: "Unable to review history", description: err instanceof Error ? err.message : "Please try again.", variant: "destructive" });
    } finally {
      setIsLoadingHistory(false);
    }
  }

  async function patchLead(body: Record<string, unknown>) {
    const res = await fetch("/api/admin/leads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: leadId, ...body }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(payload.error || "Request failed.");
    return payload;
  }

  async function handleMarkCompleted() {
    setIsCompleting(true);
    try {
      await patchLead({ status: "CONVERTED" });
      onStatusChange(leadId, "CONVERTED");
      toast({ title: "Lead marked completed", description: `${leadName}'s request is now marked completed.` });
    } catch (err) {
      toast({
        title: "Failed to update lead",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsCompleting(false);
    }
  }

  async function handleTogglePin() {
    setIsTogglingPin(true);
    try {
      await patchLead({ pinned: !pinned });
      onPinnedChange(leadId, !pinned);
      toast({
        title: pinned ? "Lead unpinned" : "Lead pinned",
        description: `${leadName}'s request ${pinned ? "removed from" : "moved to"} the top of the list.`,
      });
    } catch (err) {
      toast({
        title: "Failed to update lead",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsTogglingPin(false);
    }
  }

  async function handleSendReply() {
    if (!replyMessage.trim()) return;
    setIsSendingReply(true);
    try {
      const res = await fetch("/api/admin/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: leadId, message: replyMessage.trim() }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || "Failed to send reply.");
      toast({ title: "Reply sent", description: `Email sent to ${leadEmail}.` });
      setReplyOpen(false);
      setReplyMessage("");
    } catch (err) {
      toast({
        title: "Failed to send reply",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSendingReply(false);
    }
  }

  async function handleArchive() {
    setIsDeleting(true);
    try {
      const res = await fetch("/api/admin/leads", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: leadId }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || "Failed to archive lead.");
      onDeleted(leadId);
      toast({ title: "Lead archived", description: `${leadName}'s request was closed without deleting its history.` });
      setArchiveOpen(false);
    } catch (err) {
      toast({
        title: "Failed to archive lead",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="icon-sm" variant="ghost" aria-label="Open lead actions">
            <Ellipsis className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem disabled={status === "CONVERTED" || isCompleting} onSelect={handleMarkCompleted}>
            {isCompleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            Mark Completed
          </DropdownMenuItem>
          <DropdownMenuItem disabled={isTogglingPin} onSelect={handleTogglePin}>
            {isTogglingPin ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : pinned ? (
              <PinOff className="h-4 w-4" />
            ) : (
              <Pin className="h-4 w-4" />
            )}
            {pinned ? "Unpin" : "Pin"}
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!leadEmail} onSelect={() => setReplyOpen(true)}>
            <Mail className="h-4 w-4" />
            {leadEmail ? "Reply by Email" : "No email on file"}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setHistoryOpen(true)}>
            <History className="h-4 w-4" />
            Review Chat History
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={() => setArchiveOpen(true)}>
            <Archive className="h-4 w-4" />
            Archive Lead
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={archiveOpen} onOpenChange={setArchiveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive this lead?</AlertDialogTitle>
            <AlertDialogDescription>
              This closes {leadName}&apos;s request and removes it from this view. Its chat history is retained for authorized review.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting}
              onClick={(e) => {
                e.preventDefault();
                handleArchive();
              }}
            >
              {isDeleting ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : null}
              Archive
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {historyOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl bg-white p-5 shadow-xl dark:bg-slate-900">
            <h2 className="text-lg font-bold">Review retained chat history</h2>
            <p className="mt-1 text-xs text-slate-500">Access is audited. Enter the legitimate support, dispute, or compliance reason.</p>
            {historyReplies.length === 0 ? (
              <textarea value={historyReason} onChange={(e) => setHistoryReason(e.target.value)} rows={3} placeholder="Reason for accessing this conversation…" className="mt-4 rounded-xl border p-3 text-sm dark:bg-slate-950" />
            ) : (
              <div className="mt-4 min-h-0 flex-1 space-y-2 overflow-y-auto">
                {historyReplies.map((reply) => <div key={reply.id} className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800"><p className="text-[10px] font-bold text-slate-500">{reply.authorType} · {new Date(reply.createdAt).toLocaleString()}</p><p className="mt-1 whitespace-pre-wrap">{reply.body}</p></div>)}
              </div>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" onClick={() => { setHistoryOpen(false); setHistoryReplies([]); setHistoryReason(""); }}>Close</Button>
              {historyReplies.length === 0 ? <Button onClick={handleReviewHistory} disabled={isLoadingHistory || historyReason.trim().length < 10}>{isLoadingHistory ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}Review history</Button> : null}
            </div>
          </div>
        </div>
      ) : null}

      {replyOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-300/70 bg-white p-5 shadow-lg dark:border-white/10 dark:bg-[#0f172a]">
            <div className="mb-4">
              <h2 className="text-lg font-semibold">Reply to {leadName}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">Sends an email to {leadEmail}.</p>
            </div>
            <textarea
              value={replyMessage}
              onChange={(e) => setReplyMessage(e.target.value)}
              rows={5}
              placeholder="Write your reply..."
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-primary/40 dark:border-white/20 dark:bg-transparent"
              autoFocus
            />
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" type="button" onClick={() => setReplyOpen(false)} disabled={isSendingReply}>
                Cancel
              </Button>
              <Button type="button" onClick={handleSendReply} disabled={isSendingReply || !replyMessage.trim()}>
                {isSendingReply ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : null}
                Send Reply
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
