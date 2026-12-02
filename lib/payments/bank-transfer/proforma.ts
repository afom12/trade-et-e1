import { randomUUID } from "node:crypto";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireCompanyManager, requireCompanyMember } from "@/lib/company-membership";
import { convertUsdToEtb } from "@/lib/currency-formatting";
import { getServerExchangeRate } from "@/lib/exchange-rate";
import { fail } from "@/lib/new-pkgcontroller/errors";
import { createNewPkgRequest } from "@/lib/new-pkgcontroller/requests";
import { createLegacyPackageRequest } from "@/lib/seller-package-request";
import { formatMarketplaceLabel } from "@/lib/seller-package-cart";
import { getBankTransferConfig, type BankTransferAccount } from "./config";

/** NewPkgEvent.action recorded when a proforma invoice is issued. */
export const PROFORMA_EVENT_ACTION = "PROFORMA_ISSUED";

export const bankTransferRequestSchema = z.object({
  companyId: z.string().trim().min(1).max(100),
  packageId: z.string().trim().min(1).max(100),
  requestKey: z.uuid().optional(),
  purchaseOrder: z.string().trim().max(64).optional(),
}).strict();

export type BankTransferRequest = z.infer<typeof bankTransferRequestSchema>;

export type Proforma = {
  number: string;
  subscriptionId: string;
  source: "manager" | "legacy";
  status: string;
  issuedAt: string;
  validUntil: string;
  purchaseOrder: string | null;
  seller: { legalName: string; tin: string | null };
  billTo: {
    legalName: string;
    tin: string | null;
    address: string | null;
    email: string | null;
    phone: string | null;
  };
  item: { name: string; description: string; quantity: 1; unitPrice: number; currency: string };
  total: { amount: number; currency: string };
  /** ETB amount to wire when the package is priced in USD. */
  etbEquivalent: { amount: number; exchangeRate: number } | null;
  payment: {
    reference: string;
    accounts: BankTransferAccount[];
    salesEmail: string | null;
    salesPhone: string;
  };
};

type ProformaMetadata = {
  proformaNumber: string;
  purchaseOrder?: string | null;
  amountEtb?: number | null;
  exchangeRate?: number | null;
};

/** Printable invoice page for a subscription's proforma. */
export function proformaPath(subscriptionId: string) {
  return `/packages/proforma/${encodeURIComponent(subscriptionId)}`;
}

/** Stable, human-quotable invoice number: PF-YYYYMMDD-XXXXXXXX. */
export function proformaNumber(subscriptionId: string, issuedAt: Date) {
  const day = issuedAt.toISOString().slice(0, 10).replace(/-/g, "");
  return `PF-${day}-${subscriptionId.slice(-8).toUpperCase()}`;
}

/** USD packages are wired in ETB at the rate captured when the proforma is issued. */
export function etbEquivalent(amount: number, currency: string, exchangeRate: number) {
  if (currency.toUpperCase() !== "USD") return null;
  return { amount: convertUsdToEtb(amount, exchangeRate), exchangeRate };
}

type Snapshot = {
  subscriptionId: string;
  source: Proforma["source"];
  status: string;
  issuedAt: Date;
  itemName: string;
  itemDescription: string;
  amount: number;
  currency: string;
  company: {
    legalName: string;
    tinNumber: string | null;
    addressLine1: string | null;
    city: string | null;
    countryCode: string;
    email: string | null;
    phone: string | null;
  };
  metadata?: ProformaMetadata | null;
  /** Current ETB-per-USD rate, used when no rate was captured at issue time. */
  exchangeRate: number;
};

export function buildProforma(snapshot: Snapshot, config = getBankTransferConfig()): Proforma {
  const number = snapshot.metadata?.proformaNumber ?? proformaNumber(snapshot.subscriptionId, snapshot.issuedAt);
  const validUntil = new Date(snapshot.issuedAt.getTime() + config.validityDays * 86_400_000);
  const storedEtb = snapshot.metadata?.amountEtb && snapshot.metadata.exchangeRate
    ? { amount: snapshot.metadata.amountEtb, exchangeRate: snapshot.metadata.exchangeRate }
    : null;
  const address = [snapshot.company.addressLine1, snapshot.company.city, snapshot.company.countryCode]
    .filter(Boolean)
    .join(", ");
  return {
    number,
    subscriptionId: snapshot.subscriptionId,
    source: snapshot.source,
    status: snapshot.status,
    issuedAt: snapshot.issuedAt.toISOString(),
    validUntil: validUntil.toISOString(),
    purchaseOrder: snapshot.metadata?.purchaseOrder ?? null,
    seller: { legalName: config.sellerLegalName, tin: config.sellerTin },
    billTo: {
      legalName: snapshot.company.legalName,
      tin: snapshot.company.tinNumber,
      address: address || null,
      email: snapshot.company.email,
      phone: snapshot.company.phone,
    },
    item: {
      name: snapshot.itemName,
      description: snapshot.itemDescription,
      quantity: 1,
      unitPrice: snapshot.amount,
      currency: snapshot.currency,
    },
    total: { amount: snapshot.amount, currency: snapshot.currency },
    etbEquivalent: storedEtb ?? etbEquivalent(snapshot.amount, snapshot.currency, snapshot.exchangeRate),
    payment: {
      reference: number,
      accounts: config.accounts,
      salesEmail: config.salesEmail,
      salesPhone: config.salesPhone,
    },
  };
}

const companySelect = {
  legalName: true,
  tinNumber: true,
  addressLine1: true,
  city: true,
  countryCode: true,
  email: true,
  phone: true,
} as const;

function termLabel(months: number, days: number) {
  if (days > 0) return `${days} day${days === 1 ? "" : "s"}`;
  if (months > 0) return `${months} month${months === 1 ? "" : "s"}`;
  return "No expiry";
}

async function loadManagerProforma(subscriptionId: string) {
  const row = await prisma.newPkgSubscription.findUnique({
    where: { id: subscriptionId },
    include: {
      company: { select: companySelect },
      events: { where: { action: PROFORMA_EVENT_ACTION }, orderBy: { createdAt: "asc" }, take: 1 },
    },
  });
  if (!row) return null;
  const event = row.events[0];
  return {
    companyId: row.companyId,
    proforma: buildProforma({
      exchangeRate: await getServerExchangeRate(),
      subscriptionId: row.id,
      source: "manager",
      status: row.status,
      issuedAt: event?.createdAt ?? row.createdAt,
      itemName: row.planName,
      itemDescription: `${row.marketplaces.map(formatMarketplaceLabel).join(" + ")} · ${termLabel(row.termMonths, row.termDays)}`,
      amount: Number(row.price),
      currency: row.currency,
      company: row.company,
      metadata: (event?.metadata as ProformaMetadata | null) ?? null,
    }),
  };
}

async function loadLegacyProforma(subscriptionId: string) {
  const row = await prisma.userSubscription.findUnique({
    where: { id: subscriptionId },
    include: { package: true, company: { select: companySelect } },
  });
  if (!row?.company || !row.companyId) return null;
  return {
    companyId: row.companyId,
    proforma: buildProforma({
      exchangeRate: await getServerExchangeRate(),
      subscriptionId: row.id,
      source: "legacy",
      status: row.status,
      issuedAt: row.createdAt,
      itemName: row.package.name,
      itemDescription: `Seller package · ${row.package.durationDays} days`,
      amount: Number(row.package.price),
      currency: row.package.currency,
      company: row.company,
    }),
  };
}

/** Loads a proforma for any active member of the billed company, else null. */
export async function getProformaForUser(subscriptionId: string, userId: string): Promise<Proforma | null> {
  const found = (await loadManagerProforma(subscriptionId)) ?? (await loadLegacyProforma(subscriptionId));
  if (!found) return null;
  if (!(await requireCompanyMember(userId, found.companyId))) return null;
  return found.proforma;
}

/**
 * Bank-transfer intake: files a PENDING manual-payment request for the
 * package (the same request an admin confirms in Package Manager) and issues
 * its proforma invoice. Asking again for a package that already has a pending
 * manual request returns that request's proforma instead of failing.
 */
export async function requestBankTransferProforma(
  user: { id: string; name: string },
  input: BankTransferRequest,
): Promise<{ proforma: Proforma; created: boolean }> {
  if (!(await requireCompanyManager(user.id, input.companyId))) {
    fail(403, "Only a company owner or admin can request a proforma invoice.");
  }

  const legacy = await prisma.servicePackage.findFirst({
    where: { id: input.packageId, isActive: true, audience: "SELLER" },
    select: { id: true },
  });

  if (legacy) {
    const existing = await prisma.userSubscription.findFirst({
      where: { companyId: input.companyId, packageId: legacy.id, status: "PENDING", paymentReference: null },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });
    const id = existing?.id
      ?? (await createLegacyPackageRequest({
        userId: user.id,
        companyId: input.companyId,
        packageId: legacy.id,
        bankTransfer: true,
      })).id;
    const loaded = await loadLegacyProforma(id);
    if (!loaded) return fail(404, "Proforma invoice could not be prepared.");
    return {
      proforma: { ...loaded.proforma, purchaseOrder: input.purchaseOrder || null },
      created: !existing,
    };
  }

  const plan = await prisma.newPkgPlan.findFirst({
    where: { id: input.packageId, isActive: true },
    select: { id: true, marketplaces: true, price: true, currency: true },
  });
  if (!plan) return fail(404, "Selected package is not available.");
  if (Number(plan.price) === 0) fail(400, "Free packages don't need a proforma invoice.");

  const existing = await prisma.newPkgSubscription.findFirst({
    where: {
      companyId: input.companyId,
      planId: plan.id,
      status: "PENDING",
      paymentMethod: "MANUAL",
      paymentReference: null,
    },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });

  let subscriptionId = existing?.id;
  if (!subscriptionId) {
    const exchangeRate = await getServerExchangeRate();
    const { subscriptions } = await createNewPkgRequest(
      {
        userId: user.id,
        userName: user.name,
        companyId: input.companyId,
        requestKey: input.requestKey ?? randomUUID(),
        marketplaces: plan.marketplaces,
        planIds: [plan.id],
        bankTransfer: true,
      },
      async (tx, created) => {
        for (const subscription of created) {
          const issuedAt = new Date();
          const etb = etbEquivalent(Number(subscription.price), subscription.currency, exchangeRate);
          const metadata: ProformaMetadata = {
            proformaNumber: proformaNumber(subscription.id, issuedAt),
            purchaseOrder: input.purchaseOrder || null,
            amountEtb: etb?.amount ?? null,
            exchangeRate: etb?.exchangeRate ?? null,
          };
          await tx.newPkgEvent.create({
            data: {
              subscriptionId: subscription.id,
              actorId: user.id,
              action: PROFORMA_EVENT_ACTION,
              eventType: "BANK_TRANSFER_PROFORMA_ISSUED",
              metadata,
              createdAt: issuedAt,
            },
          });
        }
      },
    );
    subscriptionId = subscriptions[0].id;
  }

  const loaded = await loadManagerProforma(subscriptionId);
  if (!loaded) return fail(404, "Proforma invoice could not be prepared.");
  return { proforma: loaded.proforma, created: !existing };
}
