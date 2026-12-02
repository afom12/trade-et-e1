import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { isWorldCountryCode } from "@/lib/countries";
import { listOpenPayments } from "@/lib/new-pkgcontroller/open-payments";
import { isEthiopiaCountry, LOCAL_PACKAGE_MARKETPLACES } from "@/lib/seller-country-markets";

type Client = Prisma.TransactionClient | typeof prisma;

export type CountryChangeRefusal = { status: 400 | 403 | 409; error: string };

/**
 * Whether a company may change its registered business country, which decides
 * its marketplaces and payment methods (see lib/seller-country-markets.ts):
 *
 * - only a valid country, set by the company owner or an admin;
 * - locked once verification is approved, like the rest of the legal identity;
 * - leaving Ethiopia is refused while the company still holds or awaits a
 *   Local Shop / Local B2B package, or has an open Chapa or bank-transfer
 *   payment, which a business outside Ethiopia could no longer use.
 *
 * Returns null when the change is allowed.
 */
export async function countryChangeRefusal(
  client: Client,
  input: {
    companyId: string;
    from: string | null | undefined;
    to: string;
    role: string | null;
    adminAccess: boolean;
    verificationStatus: string | null | undefined;
    now?: Date;
  },
): Promise<CountryChangeRefusal | null> {
  if (!isWorldCountryCode(input.to)) return { status: 400, error: "Select a valid business country." };
  if ((input.from ?? "ET").toUpperCase() === input.to) return null;
  if (!input.adminAccess && input.role !== "OWNER" && input.role !== "ADMIN") {
    return { status: 403, error: "Only the company owner or an admin can change the business country." };
  }
  if (!input.adminAccess && input.verificationStatus === "APPROVED") {
    return {
      status: 409,
      error: "Your business country is part of your verified identity and is locked. Contact support to change it.",
    };
  }
  if (!isEthiopiaCountry(input.from) || isEthiopiaCountry(input.to)) return null;

  const now = input.now ?? new Date();
  const local = [...LOCAL_PACKAGE_MARKETPLACES];
  const [localPackage, legacyLocal, open] = await Promise.all([
    client.newPkgSubscription.findFirst({
      where: {
        companyId: input.companyId,
        status: { in: ["ACTIVE", "PENDING"] },
        marketplaces: { hasSome: local },
        OR: [{ endDate: null }, { endDate: { gt: now } }],
      },
      select: { planName: true },
    }),
    client.userSubscription.findFirst({
      where: {
        companyId: input.companyId,
        status: { in: ["ACTIVE", "PENDING"] },
        package: { track: "LOCAL_B2B" },
        OR: [{ status: "PENDING" }, { endDate: { gte: now } }],
      },
      select: { package: { select: { name: true } } },
    }),
    listOpenPayments(client, input.companyId),
  ]);

  const heldName = localPackage?.planName ?? legacyLocal?.package.name;
  if (heldName) {
    return {
      status: 409,
      error: `Your ${heldName} package is for a local Ethiopian marketplace. You can change the country once it has ended or been cancelled.`,
    };
  }
  const localPayment = open.find(payment => payment.gateway === "CHAPA" || payment.gateway === "MANUAL");
  if (localPayment) {
    return {
      status: 409,
      error: `Finish or cancel your open ${localPayment.gateway === "CHAPA" ? "Chapa" : "bank-transfer"} payment on the Packages page before changing the country.`,
    };
  }
  return null;
}
