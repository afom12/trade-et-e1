import { Lock, MessageCircle } from "lucide-react";

const SUPPORT_WHATSAPP = "https://wa.me/251904944444?text=" + encodeURIComponent("Hello TradeEthiopia, my seller account is locked. Can you help?");

/** Shown on every seller page while an admin lock is in place. */
export function SellerLockedNotice({ reason }: { reason: string | null }) {
  return (
    <div role="alert" className="mx-3.5 mt-3.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:mx-5 md:mx-8 dark:border-rose-900/60 dark:bg-rose-950/30">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-rose-900 dark:text-rose-100">Your seller account is locked</p>
            <p className="mt-0.5 text-xs text-rose-800 dark:text-rose-200">
              {reason ?? "Our team paused your account."} Your listings are hidden and you can&apos;t post or send
              messages until it&apos;s resolved. Nothing has been deleted.
            </p>
          </div>
        </div>
        <a
          href={SUPPORT_WHATSAPP}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-rose-700 px-4 text-xs font-bold text-white hover:bg-rose-800"
        >
          <MessageCircle className="h-3.5 w-3.5" /> Contact support
        </a>
      </div>
    </div>
  );
}
