import Link from "next/link";
import { ArrowRight, Clock, FileWarning } from "lucide-react";
import type { VerificationReminder } from "@/lib/seller-verification-reminder";

/** Sleek, mobile-app native verification banner; renders nothing when there is nothing to say. */
export function VerificationReminderBanner({
  reminder,
  documentsHref,
}: {
  reminder: VerificationReminder | null;
  /** Documents page; omit when already on it. */
  documentsHref?: string;
}) {
  if (!reminder) return null;
  const action = reminder.tone === "action";
  const Icon = action ? FileWarning : Clock;
  return (
    <div
      role="status"
      data-tour="seller-verification"
      className={`relative overflow-hidden rounded-xl sm:rounded-2xl border p-3 sm:p-3.5 transition-all flex items-center justify-between gap-3 ${
        action
          ? "border-amber-200/90 bg-amber-50/80 dark:border-amber-900/40 dark:bg-amber-950/20"
          : "border-sky-200/60 bg-gradient-to-r from-sky-50/70 via-blue-50/40 to-white/60 dark:border-sky-900/30 dark:from-sky-950/20 dark:via-blue-950/10 dark:to-transparent"
      }`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
            action
              ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
              : "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300"
          }`}
        >
          <Icon className="h-4 w-4" aria-hidden />
        </div>
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-tight">
            {reminder.title}
          </p>
          <p className="mt-0.5 line-clamp-2 text-[11px] sm:line-clamp-none sm:text-xs text-slate-600 dark:text-slate-300 leading-snug">
            {reminder.body}
          </p>
        </div>
      </div>
      {action && reminder.cta && documentsHref ? (
        <Link
          href={documentsHref}
          className="inline-flex min-h-8 sm:min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 sm:px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
        >
          {reminder.cta} <ArrowRight className="h-3 w-3" />
        </Link>
      ) : null}
    </div>
  );
}
