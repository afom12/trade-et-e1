"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Lock, Mail, MessageCircle, Phone } from "lucide-react";
import { getInquiryAuthUrl } from "@/lib/inquiry-auth";
import type { AfricaContactChannel, AfricaDirectContact, AfricaListingSource } from "../types";
import { InquiryForm } from "./inquiry-form";
import { buttonStyles } from "./ui";

interface ViewerContact {
  channel: AfricaContactChannel;
  direct: AfricaDirectContact | null;
  canRequestUnlock: boolean;
  signedIn: boolean;
  supplierCompanyId: string | null;
}

type LoadState = { kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; contact: ViewerContact };

/**
 * Viewer-specific contact options for a listing, loaded from
 * /api/africa-trade/listings/:id/contact so the product page itself stays
 * cacheable. Direct supplier details appear only when the server says this
 * viewer is authorized; nothing here is ever a placeholder number.
 */
export function ContactPanel({
  listingId,
  listingSource,
  listingTitle,
  defaultUnit,
  offeredIncoterms,
}: {
  listingId: string;
  listingSource: AfricaListingSource;
  listingTitle: string;
  defaultUnit: string | null;
  offeredIncoterms: string[];
}) {
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [unlock, setUnlock] = useState<{ busy: boolean; message: string | null }>({ busy: false, message: null });

  /** Fetches the viewer's contact options; returns the next state instead of setting it. */
  const fetchContact = useCallback(async (): Promise<LoadState> => {
    try {
      const response = await fetch(
        `/api/africa-trade/listings/${encodeURIComponent(listingId)}/contact?source=${listingSource}`,
        { cache: "no-store" },
      );
      const body = await response.json().catch(() => null);
      if (!response.ok) return { kind: "error", message: body?.error ?? "Contact options could not be loaded." };
      return { kind: "ready", contact: body as ViewerContact };
    } catch {
      return { kind: "error", message: "Contact options could not be loaded. Check your connection." };
    }
  }, [listingId, listingSource]);

  // Initial load: state starts as "loading", and is only set once the request
  // settles (ignored if the component unmounted or the listing changed).
  useEffect(() => {
    let active = true;
    void fetchContact().then((next) => {
      if (active) setState(next);
    });
    return () => {
      active = false;
    };
  }, [fetchContact]);

  /** Retry / refresh, triggered by user actions. */
  const load = useCallback(async () => {
    setState({ kind: "loading" });
    setState(await fetchContact());
  }, [fetchContact]);

  async function requestUnlock(companyId: string) {
    setUnlock({ busy: true, message: null });
    try {
      const response = await fetch("/api/buyer/suppliers/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        setUnlock({ busy: false, message: body?.error ?? "The supplier's contact details could not be unlocked." });
        return;
      }
      setUnlock({ busy: false, message: null });
      await load();
    } catch {
      setUnlock({ busy: false, message: "The request failed. Check your connection and try again." });
    }
  }

  if (state.kind === "loading") {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading contact options…
      </div>
    );
  }

  if (state.kind === "error") {
    return (
      <div role="alert" className="space-y-2 text-sm">
        <p className="text-destructive">{state.message}</p>
        <button type="button" onClick={() => void load()} className="font-semibold underline">
          Try again
        </button>
      </div>
    );
  }

  const { contact } = state;
  const callbackPath = typeof window !== "undefined" ? `${window.location.pathname}${window.location.search}` : "/marketplace/africa";

  return (
    <div className="space-y-4">
      {contact.direct ? (
        <div className="space-y-2 rounded-lg border border-border p-3 text-sm">
          <p className="font-semibold">Supplier contact</p>
          {contact.direct.phone ? (
            <a href={`tel:${contact.direct.phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-2 hover:underline">
              <Phone className="h-4 w-4" aria-hidden="true" /> {contact.direct.phone}
            </a>
          ) : null}
          {contact.direct.whatsappUrl ? (
            <a href={contact.direct.whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:underline">
              <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp
            </a>
          ) : null}
          {contact.direct.email ? (
            <a href={`mailto:${contact.direct.email}`} className="flex items-center gap-2 break-all hover:underline">
              <Mail className="h-4 w-4" aria-hidden="true" /> {contact.direct.email}
            </a>
          ) : null}
        </div>
      ) : contact.canRequestUnlock && contact.signedIn && contact.supplierCompanyId ? (
        <div className="space-y-2 rounded-lg border border-dashed border-border p-3 text-sm">
          <p className="flex items-center gap-2 font-semibold">
            <Lock className="h-4 w-4" aria-hidden="true" /> Direct contact details are protected
          </p>
          <p className="text-muted-foreground">
            Unlock this verified supplier with your sourcing package to see their phone and email, or send an inquiry below.
          </p>
          <button
            type="button"
            disabled={unlock.busy}
            onClick={() => void requestUnlock(contact.supplierCompanyId!)}
            className={`${buttonStyles.secondary} h-9 px-3 disabled:opacity-60`}
          >
            {unlock.busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            Unlock supplier contact
          </button>
          {unlock.message ? <p role="alert" className="text-destructive">{unlock.message}</p> : null}
        </div>
      ) : null}

      {contact.signedIn ? (
        <InquiryForm
          listingId={listingId}
          listingSource={listingSource}
          listingTitle={listingTitle}
          channel={contact.channel}
          defaultUnit={defaultUnit}
          offeredIncoterms={offeredIncoterms}
        />
      ) : (
        <div className="space-y-3 text-sm">
          <p className="text-muted-foreground">
            Sign in to send an inquiry to{" "}
            <span className="font-medium text-foreground">
              {contact.channel.kind === "SUPPLIER_INBOX" ? contact.channel.supplierName : "the TradeEthiopia trade desk"}
            </span>
            . Replies arrive in your messages and by email.
          </p>
          <div className="flex gap-2">
            <Link href={getInquiryAuthUrl("sign-in", callbackPath)} className={`${buttonStyles.primary} h-10 flex-1`}>
              Sign in
            </Link>
            <Link href={getInquiryAuthUrl("sign-up", callbackPath)} className={`${buttonStyles.secondary} h-10 flex-1`}>
              Create account
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
