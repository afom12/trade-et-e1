"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { clearPendingContact, peekPendingContact, type PendingContact } from "@/lib/pending-contact";

const SmartLeadModal = dynamic(() => import("@/components/smart-lead-modal").then((module) => module.SmartLeadModal));

/**
 * Reopens "Contact supplier" after a visitor signed in from it, on the page
 * they started from, with the same product and supplier.
 */
export function PendingContactResume() {
  const { data: session } = authClient.useSession();
  const signedIn = Boolean(session?.user);
  const [checked, setChecked] = useState(false);
  const [contact, setContact] = useState<PendingContact | null>(null);

  // Read once the session is known, during render like the other resume steps.
  if (signedIn && !checked && typeof window !== "undefined") {
    setChecked(true);
    setContact(peekPendingContact());
  }

  // Used once: a refresh or Back does not reopen it.
  useEffect(() => {
    if (contact) clearPendingContact();
  }, [contact]);

  if (!contact) return null;
  return <SmartLeadModal isOpen onClose={() => setContact(null)} {...contact} />;
}
