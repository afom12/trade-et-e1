"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Flag, Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { LISTING_REPORT_REASONS, LISTING_REPORT_REASON_LABELS, type ListingReportReason } from "../policy/listing-report";

type State =
  | { kind: "closed" }
  | { kind: "open"; error: string | null }
  | { kind: "sending" }
  | { kind: "done"; message: string };

/**
 * "Report this listing" — inline, so it never traps focus or covers the page.
 * Signed-out visitors are sent to sign-in and brought back here. The submit
 * button is disabled while sending, so a double click cannot send twice (the
 * server also allows one report per account per listing).
 */
export function ReportListing({ listingId, source, pathname }: { listingId: string; source: "catalog" | "seller"; pathname: string }) {
  const { data: session, isPending } = authClient.useSession();
  const [state, setState] = useState<State>({ kind: "closed" });
  const [reason, setReason] = useState<ListingReportReason | "">("");
  const [details, setDetails] = useState("");
  const formId = useId();
  const firstOption = useRef<HTMLInputElement>(null);

  if (state.kind === "done") {
    return (
      <p role="status" className="mt-3 flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-[12px] font-medium text-emerald-800 dark:bg-africa-soft dark:text-africa-ink">
        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {state.message}
      </p>
    );
  }

  if (state.kind === "closed") {
    return (
      <button
        type="button"
        onClick={() => {
          setState({ kind: "open", error: null });
          requestAnimationFrame(() => firstOption.current?.focus());
        }}
        className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
        aria-expanded="false"
        aria-controls={formId}
      >
        <Flag className="h-3.5 w-3.5" aria-hidden="true" /> Report this listing
      </button>
    );
  }

  if (!isPending && !session?.user) {
    return (
      <div id={formId} className="mt-3 rounded-lg border border-border p-3 text-[12px]">
        <p className="font-semibold">Sign in to report this listing</p>
        <p className="mt-0.5 text-muted-foreground">Reports are tied to an account so our team can follow up.</p>
        <Link
          href={`/sign-in?callbackUrl=${encodeURIComponent(pathname)}`}
          className="mt-2 inline-flex h-8 items-center rounded-lg bg-africa px-3 font-semibold text-africa-foreground"
        >
          Sign in
        </Link>
      </div>
    );
  }

  const sending = state.kind === "sending";

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!reason) {
      setState({ kind: "open", error: "Choose what is wrong with this listing." });
      return;
    }
    setState({ kind: "sending" });
    try {
      const response = await fetch(`/api/africa-trade/listings/${encodeURIComponent(listingId)}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source, reason, details }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string; code?: string };
      if (response.ok) {
        setState({ kind: "done", message: "Thank you. Our team will review this listing." });
      } else if (data.code === "ALREADY_REPORTED") {
        setState({ kind: "done", message: data.error ?? "You have already reported this listing." });
      } else {
        setState({ kind: "open", error: data.error ?? "Your report could not be sent. Please try again." });
      }
    } catch {
      setState({ kind: "open", error: "Network problem. Please check your connection and try again." });
    }
  }

  const error = state.kind === "open" ? state.error : null;

  return (
    <form id={formId} onSubmit={submit} className="mt-3 rounded-lg border border-border p-3 text-[12px]" aria-label="Report this listing">
      <fieldset disabled={sending}>
        <legend className="font-semibold">What is wrong with this listing?</legend>
        <div className="mt-2 grid gap-1.5">
          {LISTING_REPORT_REASONS.map((value, index) => (
            <label key={value} className="flex cursor-pointer items-center gap-2">
              <input
                ref={index === 0 ? firstOption : undefined}
                type="radio"
                name={`${formId}-reason`}
                value={value}
                checked={reason === value}
                onChange={() => setReason(value)}
                className="h-3.5 w-3.5 accent-[#15803d]"
              />
              {LISTING_REPORT_REASON_LABELS[value]}
            </label>
          ))}
        </div>
        <label htmlFor={`${formId}-details`} className="mt-3 block font-semibold">
          Details {reason === "OTHER" ? "(required)" : "(optional)"}
        </label>
        <textarea
          id={`${formId}-details`}
          value={details}
          onChange={(event) => setDetails(event.target.value.slice(0, 1000))}
          rows={3}
          maxLength={1000}
          placeholder="What did you notice? Do not include passwords or payment details."
          className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-2 text-[12px] focus:border-[#15803d] focus:outline-none"
        />
        {error ? (
          <p role="alert" className="mt-2 font-semibold text-red-700 dark:text-red-400">
            {error}
          </p>
        ) : null}
        <div className="mt-3 flex items-center gap-2">
          <button type="submit" className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-africa px-3 font-semibold text-africa-foreground disabled:opacity-60">
            {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Flag className="h-3.5 w-3.5" aria-hidden="true" />}
            {sending ? "Sending…" : "Send report"}
          </button>
          <button type="button" onClick={() => setState({ kind: "closed" })} className="h-8 rounded-lg px-3 font-semibold text-muted-foreground hover:text-foreground">
            Cancel
          </button>
        </div>
      </fieldset>
    </form>
  );
}
