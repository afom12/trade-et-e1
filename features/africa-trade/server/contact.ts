import prisma from "@/lib/prisma";
import { requireCompanyMember } from "@/lib/company-membership";
import { resolveListingContact, type ContactResolution } from "../policy/contact-policy";
import type { AfricaListingSource } from "../types";
import { getListingOwner } from "./listings";

export interface ViewerContactResult extends ContactResolution {
  signedIn: boolean;
  /** Supplier company id, only so the client can call the existing unlock API. */
  supplierCompanyId: string | null;
}

/**
 * Resolves what the current viewer may see and use to contact the party
 * behind a listing. Returns null when the listing is not publicly visible.
 * Personalised and uncached; private contact fields leave the server only
 * through `resolveListingContact` for an authorized viewer.
 */
export async function getViewerContact(
  listingId: string,
  source: AfricaListingSource,
  viewerUserId: string | null,
): Promise<ViewerContactResult | null> {
  const owner = await getListingOwner(listingId, source);
  if (!owner) return null;

  const company = owner.company;
  let hasSupplierGrant = false;
  let isSupplierMember = false;
  if (viewerUserId && company) {
    const [grant, membership] = await Promise.all([
      prisma.supplierAccessGrant.findUnique({
        where: { userId_companyId: { userId: viewerUserId, companyId: company.id } },
        select: { id: true },
      }),
      requireCompanyMember(viewerUserId, company.id),
    ]);
    hasSupplierGrant = Boolean(grant);
    isSupplierMember = Boolean(membership);
  }

  const resolution = resolveListingContact(
    company
      ? { companyId: company.id, displayName: company.displayName, phone: company.phone, email: company.email, status: company.status }
      : null,
    { signedIn: Boolean(viewerUserId), hasSupplierGrant, isSupplierMember },
  );

  return { ...resolution, signedIn: Boolean(viewerUserId), supplierCompanyId: company?.id ?? null };
}
