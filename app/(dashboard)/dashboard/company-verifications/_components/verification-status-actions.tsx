"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";

type VerificationStatus = "NOT_SUBMITTED" | "IN_REVIEW" | "APPROVED" | "REJECTED" | "ESCALATED";

type VerificationStatusActionsProps = {
  companyId: string;
  currentStatus: VerificationStatus;
};

const STATUS_OPTIONS: VerificationStatus[] = ["IN_REVIEW", "APPROVED", "REJECTED", "ESCALATED", "NOT_SUBMITTED"];

/** "Rejected" asks the seller for changes; it never stops them selling (use Lock for that). */
const STATUS_LABELS: Record<VerificationStatus, string> = {
  IN_REVIEW: "In review",
  APPROVED: "Approve (verified)",
  REJECTED: "Ask for changes",
  ESCALATED: "Escalate",
  NOT_SUBMITTED: "Not submitted",
};

export function VerificationStatusActions({ companyId, currentStatus }: VerificationStatusActionsProps) {
  const router = useRouter();
  const [status, setStatus] = useState<VerificationStatus>(currentStatus);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const unchanged = useMemo(() => status === currentStatus, [status, currentStatus]);

  async function handleUpdate() {
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/admin/companies/${companyId}/verification-status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          rejectionReason: status === "REJECTED" ? rejectionReason : "",
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as { error?: string };

      if (!response.ok) {
        toast({
          title: "Update failed",
          description: payload.error ?? "Failed to update verification status.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Verification updated",
        description: "Company verification status has been updated.",
      });
      router.refresh();
    } catch {
      toast({
        title: "Update failed",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <select
          className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs dark:border-white/20 dark:bg-white/5"
          onChange={(event) => setStatus(event.target.value as VerificationStatus)}
          value={status}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {STATUS_LABELS[option]}
            </option>
          ))}
        </select>
        <Button disabled={isSubmitting || unchanged} onClick={handleUpdate} size="sm" type="button">
          {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
          Update
        </Button>
      </div>

      {status === "REJECTED" ? (
        <Input
          className="h-8 text-xs"
          onChange={(event) => setRejectionReason(event.target.value)}
          placeholder="What should the seller change? (shown to them)"
          value={rejectionReason}
        />
      ) : null}
    </div>
  );
}
