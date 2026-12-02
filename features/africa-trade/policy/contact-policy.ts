import { compactPhone, isValidContactPhone } from "@/lib/validation/phone";
import type { AfricaContactChannel, AfricaDirectContact } from "../types";

/**
 * Hybrid supplier-contact model for Africa Trade.
 *
 * - A listing owned by a real supplier company sends inquiries to that
 *   company's leads inbox (SUPPLIER_INBOX), through the shared lead service.
 * - A listing with no supplier account (admin catalogue entry) sends
 *   inquiries to the TradeEthiopia trade desk (TRADE_DESK), labelled as such.
 * - Direct phone / email / WhatsApp details are released only to viewers the
 *   platform has already authorized for that supplier: a SupplierAccessGrant
 *   (the existing unlock flow in lib/supplier-access.ts) or membership of the
 *   supplier company itself. This mirrors the public supplier directory
 *   (app/api/suppliers/route.ts), where contacts are withheld server-side.
 *
 * Invented or platform placeholder numbers are never shown as a supplier's.
 */

export interface ContactPolicySupplier {
  companyId: string;
  displayName: string;
  phone: string | null;
  email: string | null;
  /** Platform verification status (`Company.status`). */
  status: string;
}

export interface ContactPolicyViewer {
  signedIn: boolean;
  /** Viewer holds a SupplierAccessGrant for this supplier company. */
  hasSupplierGrant: boolean;
  /** Viewer is an active member of the supplier company. */
  isSupplierMember: boolean;
}

export interface ContactResolution {
  channel: AfricaContactChannel;
  /** Direct details, present only for an authorized viewer. */
  direct: AfricaDirectContact | null;
  /** True when direct details exist but the viewer must unlock the supplier first. */
  canRequestUnlock: boolean;
}

/** `https://wa.me/<digits>` for a valid phone number, or null. Ethiopian 0-prefixed numbers gain +251. */
export function buildWhatsAppUrl(phone: string | null | undefined): string | null {
  if (!phone || !isValidContactPhone(phone)) return null;
  const compact = compactPhone(phone);
  const international = compact.startsWith("+") ? compact.slice(1) : `251${compact.slice(1)}`;
  return /^\d{8,15}$/.test(international) ? `https://wa.me/${international}` : null;
}

export function resolveListingContact(
  supplier: ContactPolicySupplier | null,
  viewer: ContactPolicyViewer,
): ContactResolution {
  if (!supplier) {
    return { channel: { kind: "TRADE_DESK" }, direct: null, canRequestUnlock: false };
  }

  const channel: AfricaContactChannel = { kind: "SUPPLIER_INBOX", supplierName: supplier.displayName };
  const phone = supplier.phone && isValidContactPhone(supplier.phone) ? supplier.phone.trim() : null;
  const email = supplier.email?.trim() || null;
  const hasDirectDetails = Boolean(phone || email);
  // Only verified suppliers' contacts are ever released, matching the
  // directory's unlock eligibility (unlockableCompanyWhere).
  const releasable = hasDirectDetails && supplier.status === "VERIFIED";
  const authorized = viewer.signedIn && (viewer.hasSupplierGrant || viewer.isSupplierMember);

  if (releasable && authorized) {
    return {
      channel,
      direct: { phone, email, whatsappUrl: buildWhatsAppUrl(phone) },
      canRequestUnlock: false,
    };
  }

  return { channel, direct: null, canRequestUnlock: releasable && !authorized };
}
