import { CircleAlert, CircleCheck, CircleDashed, CircleX, Clock3, type LucideIcon } from "lucide-react";

import type { DirectoryStatus } from "@/lib/company-verification-directory";

/** Label, hint, icon and badge style per verification status. Status is never shown by color alone. */
export const STATUS_META: Record<
  DirectoryStatus,
  { label: string; hint: string; icon: LucideIcon; iconClass: string; badge: string }
> = {
  IN_REVIEW: {
    label: "In review",
    hint: "Waiting for a decision",
    icon: Clock3,
    iconClass: "text-sky-600",
    badge: "bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30",
  },
  ESCALATED: {
    label: "Escalated",
    hint: "Needs a senior check",
    icon: CircleAlert,
    iconClass: "text-amber-600",
    badge: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30",
  },
  APPROVED: {
    label: "Approved",
    hint: "Verified companies",
    icon: CircleCheck,
    iconClass: "text-emerald-600",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30",
  },
  REJECTED: {
    label: "Rejected",
    hint: "Asked to fix documents",
    icon: CircleX,
    iconClass: "text-rose-600",
    badge: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30",
  },
  NOT_SUBMITTED: {
    label: "Not submitted",
    hint: "No documents sent yet",
    icon: CircleDashed,
    iconClass: "text-slate-400",
    badge: "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10",
  },
};

export const TRACK_LABEL: Record<string, string> = {
  international_b2b: "International B2B",
  local_ecommerce: "Local",
  global: "Global",
};
