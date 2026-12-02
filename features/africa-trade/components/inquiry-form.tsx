"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, Send } from "lucide-react";
import { INCOTERMS } from "@/lib/validation/lead";
import { ALL_AFRICAN_COUNTRIES } from "../data/countries";
import { AFRICA_INQUIRY_UNITS } from "../policy/inquiry";
import type { AfricaContactChannel, AfricaListingSource } from "../types";
import { buttonStyles, fieldStyles } from "./ui";

/** Major non-African destinations offered in addition to the 54 African countries. */
const OTHER_DESTINATIONS: Array<{ code: string; name: string }> = [
  { code: "ae", name: "United Arab Emirates" },
  { code: "sa", name: "Saudi Arabia" },
  { code: "cn", name: "China" },
  { code: "in", name: "India" },
  { code: "tr", name: "Türkiye" },
  { code: "de", name: "Germany" },
  { code: "nl", name: "Netherlands" },
  { code: "fr", name: "France" },
  { code: "it", name: "Italy" },
  { code: "es", name: "Spain" },
  { code: "gb", name: "United Kingdom" },
  { code: "us", name: "United States" },
  { code: "ca", name: "Canada" },
  { code: "br", name: "Brazil" },
];

type Delivery = { channel: "SUPPLIER_INBOX"; supplierName: string | null } | { channel: "TRADE_DESK" };

type FormState =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "sent"; delivery: Delivery; conversationUrl: string; reused: boolean }
  | { kind: "error"; message: string; field: string | null };

const fieldClass = `${fieldStyles} aria-[invalid=true]:border-destructive`;

export function InquiryForm({
  listingId,
  listingSource,
  listingTitle,
  channel,
  defaultUnit,
  offeredIncoterms,
}: {
  listingId: string;
  listingSource: AfricaListingSource;
  listingTitle: string;
  channel: AfricaContactChannel;
  defaultUnit: string | null;
  offeredIncoterms: string[];
}) {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, setState] = useState<FormState>({ kind: "idle" });
  const initialUnit = AFRICA_INQUIRY_UNITS.find((unit) => unit === defaultUnit?.toLowerCase()) ?? "kg";
  const incotermOptions = offeredIncoterms.length ? offeredIncoterms : [...INCOTERMS];
  const recipient = channel.kind === "SUPPLIER_INBOX" ? channel.supplierName : "the TradeEthiopia trade desk";

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.kind === "submitting") return; // no double submits
    const data = new FormData(event.currentTarget);
    const payload = {
      listingId,
      listingSource,
      quantity: data.get("quantity"),
      unit: data.get("unit"),
      message: data.get("message"),
      phone: data.get("phone"),
      incoterm: data.get("incoterm") || undefined,
      destinationCountry: data.get("destinationCountry") || undefined,
    };

    setState({ kind: "submitting" });
    let response: Response;
    try {
      response = await fetch("/api/africa-trade/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch {
      setState({
        kind: "error",
        field: null,
        message: "We couldn't reach the server, so we can't confirm your inquiry was sent. Check your connection, then look in My Messages before trying again.",
      });
      return;
    }

    const body = await response.json().catch(() => null);
    if (response.status === 201 && body?.success) {
      setState({ kind: "sent", delivery: body.delivery, conversationUrl: body.conversationUrl, reused: Boolean(body.reusedConversation) });
      return;
    }

    const field: string | null = typeof body?.field === "string" ? body.field : null;
    const message =
      response.status === 401
        ? "Your session has ended. Sign in again to send your inquiry."
        : typeof body?.error === "string"
          ? body.error
          : "Your inquiry was not sent. Please try again.";
    setState({ kind: "error", message, field });
    if (field) formRef.current?.querySelector<HTMLElement>(`[name="${field}"]`)?.focus();
  }

  if (state.kind === "sent") {
    const where =
      state.delivery.channel === "SUPPLIER_INBOX"
        ? `It is in ${state.delivery.supplierName ?? "the supplier"}'s leads inbox, and they have been notified.`
        : "It is with the TradeEthiopia trade desk, which handles listings without a supplier account. The desk will reply in your messages.";
    return (
      <div role="status" className="space-y-3 rounded-xl border border-africa-line bg-africa-soft p-4 text-sm">
        <p className="flex items-center gap-2 font-semibold text-africa-ink">
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          {state.reused ? "Your existing inquiry was updated" : "Inquiry sent"}
        </p>
        <p className="text-foreground">{where} We also emailed you a copy.</p>
        <Link href={state.conversationUrl} className="inline-flex font-semibold text-africa-ink underline">
          Open the conversation
        </Link>
      </div>
    );
  }

  const invalid = (name: string) => (state.kind === "error" && state.field === name ? true : undefined);
  const describedBy = (name: string) => (state.kind === "error" && state.field === name ? `${id}-error` : undefined);

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-3" noValidate={false}>
      <p className="rounded-lg bg-[#f7f9f8] px-3 py-2 text-xs text-muted-foreground dark:bg-muted">
        Your inquiry about <span className="font-medium text-foreground">{listingTitle}</span> goes to{" "}
        <span className="font-medium text-foreground">{recipient}</span>.
      </p>

      <div className="grid grid-cols-[1fr_auto] gap-2">
        <div className="space-y-1">
          <label htmlFor={`${id}-quantity`} className="text-sm font-medium">Quantity needed</label>
          <input id={`${id}-quantity`} name="quantity" type="number" inputMode="decimal" min="0.001" step="any" required aria-invalid={invalid("quantity")} aria-describedby={describedBy("quantity")} className={`${fieldClass} h-10`} />
        </div>
        <div className="space-y-1">
          <label htmlFor={`${id}-unit`} className="text-sm font-medium">Unit</label>
          <select id={`${id}-unit`} name="unit" defaultValue={initialUnit} aria-invalid={invalid("unit")} className={`${fieldClass} h-10`}>
            {AFRICA_INQUIRY_UNITS.map((unit) => (
              <option key={unit} value={unit}>{unit}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label htmlFor={`${id}-incoterm`} className="text-sm font-medium">Incoterm <span className="font-normal text-muted-foreground">(optional)</span></label>
          <select id={`${id}-incoterm`} name="incoterm" defaultValue="" className={`${fieldClass} h-10`}>
            <option value="">Not sure</option>
            {incotermOptions.map((code) => (
              <option key={code} value={code}>{code}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor={`${id}-destination`} className="text-sm font-medium">Destination <span className="font-normal text-muted-foreground">(optional)</span></label>
          <select id={`${id}-destination`} name="destinationCountry" defaultValue="" aria-invalid={invalid("destinationCountry")} className={`${fieldClass} h-10`}>
            <option value="">Choose…</option>
            <optgroup label="Africa">
              {ALL_AFRICAN_COUNTRIES.map((country) => (
                <option key={country.code} value={country.code}>{country.name}</option>
              ))}
            </optgroup>
            <optgroup label="Other markets">
              {OTHER_DESTINATIONS.map((country) => (
                <option key={country.code} value={country.code}>{country.name}</option>
              ))}
            </optgroup>
          </select>
        </div>
      </div>

      <div className="space-y-1">
        <label htmlFor={`${id}-phone`} className="text-sm font-medium">Your phone / WhatsApp</label>
        <input id={`${id}-phone`} name="phone" type="tel" autoComplete="tel" required placeholder="+234 803 123 4567" aria-invalid={invalid("phone")} aria-describedby={describedBy("phone") ?? `${id}-phone-hint`} className={`${fieldClass} h-10`} />
        <p id={`${id}-phone-hint`} className="text-xs text-muted-foreground">Include your country code, or use an Ethiopian local number.</p>
      </div>

      <div className="space-y-1">
        <label htmlFor={`${id}-message`} className="text-sm font-medium">Message</label>
        <textarea id={`${id}-message`} name="message" required minLength={10} maxLength={4000} rows={4} placeholder="Specifications, packaging, target price, delivery date, certifications you need…" aria-invalid={invalid("message")} aria-describedby={describedBy("message")} className={`${fieldClass} py-2`} />
      </div>

      {state.kind === "error" ? (
        <p id={`${id}-error`} role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{state.message}</span>
        </p>
      ) : null}

      <button
        type="submit"
        disabled={state.kind === "submitting"}
        className={`${buttonStyles.primary} h-11 w-full text-sm`}
      >
        {state.kind === "submitting" ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Sending…
          </>
        ) : (
          <>
            <Send className="h-4 w-4" aria-hidden="true" /> Send inquiry
          </>
        )}
      </button>
    </form>
  );
}
