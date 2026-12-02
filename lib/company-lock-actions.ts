import { revalidateTag } from "next/cache";
import prisma from "@/lib/prisma";
import { HttpError } from "@/lib/new-pkgcontroller/errors";
import { createAdminNotifications, notifyCompanyMembers } from "@/features/notifications/server/notify";
import { revalidateAfricaTrade } from "@/features/africa-trade/server/cache-tags";
import { B2B_MARKETPLACE_CACHE_TAGS } from "@/lib/b2b-marketplace-data";
import { GLOBAL_SELLER_PRODUCTS_CACHE_TAG } from "@/lib/global-seller-products";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-data";
import { companyStatusForVerification, isCompanyLocked, LOCKED_ACCOUNT_MESSAGE, LOCKED_SELLER_MESSAGE } from "@/lib/company-lock";
import { resolveCompanyNotifyEmail } from "@/lib/company-notify";
import { sendTransactionalEmail } from "@/lib/email/send";
import { sellerAccountLockedEmail, sellerAccountUnlockedEmail } from "@/lib/email/templates";

const SELLER_DASHBOARD_PATH = "/mydashboard/seller";

/** Emails the company's contact address. Best effort: never blocks the lock change. */
async function emailCompany(companyId: string, kind: string, message: { subject: string; html: string }) {
  try {
    const to = await resolveCompanyNotifyEmail(companyId);
    if (to) sendTransactionalEmail({ to, ...message, kind });
    else console.warn(`[email:${kind}] no reachable address for company ${companyId}`);
  } catch (error) {
    console.error(`[email:${kind}] could not be sent:`, error);
  }
}

/** Public listings are cached; a lock or unlock must show at once. */
function refreshPublicListings() {
  for (const tag of [
    HOMEPAGE_CACHE_TAGS.products,
    HOMEPAGE_CACHE_TAGS.suppliers,
    B2B_MARKETPLACE_CACHE_TAGS.products,
    B2B_MARKETPLACE_CACHE_TAGS.suppliers,
    GLOBAL_SELLER_PRODUCTS_CACHE_TAG,
  ]) {
    revalidateTag(tag, "max");
  }
  revalidateAfricaTrade();
}

/** Locks a seller company: listings hidden, posting and messaging paused. */
export async function lockCompany(input: { companyId: string; adminId: string; reason: string }) {
  const company = await prisma.company.findUnique({
    where: { id: input.companyId },
    select: { id: true, displayName: true, legalName: true, status: true },
  });
  if (!company) throw new HttpError(404, "Company not found.");
  if (isCompanyLocked(company)) throw new HttpError(409, "This company is already locked.");

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.company.update({
      where: { id: company.id },
      data: { status: "SUSPENDED", suspendedAt: now, suspendedById: input.adminId, suspensionReason: input.reason },
    });
    // Admin-side record of who locked it and why, kept after an unlock.
    await createAdminNotifications(tx, [{
      type: "VERIFICATION_DECISION",
      title: `Seller locked: ${company.displayName || company.legalName}`,
      body: input.reason,
      link: `/dashboard/company-verifications/${company.id}`,
    }]);
  });
  refreshPublicListings();
  const companyName = company.displayName || company.legalName;
  notifyCompanyMembers(company.id, {
    type: "VERIFICATION_DECISION",
    title: "Your seller account is locked",
    body: input.reason,
    link: SELLER_DASHBOARD_PATH,
  });
  await emailCompany(company.id, "seller.locked", sellerAccountLockedEmail({ companyName, reason: input.reason, dashboardPath: SELLER_DASHBOARD_PATH }));
}

/** Unlocks a seller company and restores the status its verification implies. */
export async function unlockCompany(input: { companyId: string; adminId: string }) {
  const company = await prisma.company.findUnique({
    where: { id: input.companyId },
    select: { id: true, displayName: true, legalName: true, status: true, verification: { select: { status: true } } },
  });
  if (!company) throw new HttpError(404, "Company not found.");
  if (!isCompanyLocked(company)) throw new HttpError(409, "This company is not locked.");

  await prisma.$transaction(async (tx) => {
    await tx.company.update({
      where: { id: company.id },
      data: {
        status: companyStatusForVerification(company.verification?.status ?? "NOT_SUBMITTED"),
        suspendedAt: null,
        suspendedById: null,
        suspensionReason: null,
      },
    });
    await createAdminNotifications(tx, [{
      type: "VERIFICATION_DECISION",
      title: `Seller unlocked: ${company.displayName || company.legalName}`,
      link: `/dashboard/company-verifications/${company.id}`,
    }]);
  });
  refreshPublicListings();
  notifyCompanyMembers(company.id, {
    type: "VERIFICATION_DECISION",
    title: "Your seller account is unlocked",
    body: "Your listings are visible again and you can post and reply to buyers.",
    link: SELLER_DASHBOARD_PATH,
  });
  await emailCompany(company.id, "seller.unlocked", sellerAccountUnlockedEmail({
    companyName: company.displayName || company.legalName,
    dashboardPath: SELLER_DASHBOARD_PATH,
  }));
}

/** Refusal for a locked company, worded for the side that asked. */
export async function lockedCompanyError(companyId: string | null | undefined, side: "seller" | "buyer") {
  if (!companyId) return null;
  const company = await prisma.company.findUnique({ where: { id: companyId }, select: { status: true } });
  if (!isCompanyLocked(company)) return null;
  return {
    error: side === "seller" ? LOCKED_ACCOUNT_MESSAGE : LOCKED_SELLER_MESSAGE,
    code: "SELLER_LOCKED" as const,
  };
}
