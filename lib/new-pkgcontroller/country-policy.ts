import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { countryPurchaseRefusal, type PackagePaymentGateway } from "@/lib/seller-country-markets";
import { fail } from "./errors";
import { scopeAllAccessPlanForCountry } from "@/lib/seller-country-markets";

export { LOCAL_MARKETPLACE_REFUSAL, LOCAL_PAYMENT_REFUSAL } from "@/lib/seller-country-markets";

type Client = Prisma.TransactionClient | typeof prisma;

/** Scope catalog bundles using the persisted company country, never client coverage. */
export async function scopeCompanyPlans<T extends { marketplaces: string[] }>(client: Client, companyId: string, plans: T[]): Promise<T[]> {
  const company = await client.company.findUnique({ where: { id: companyId }, select: { countryCode: true } });
  if (!company) return fail(404, "Company not found.");
  return plans.map(plan => scopeAllAccessPlanForCountry(plan, company.countryCode));
}

/**
 * Country rule, decided by the company's registered country: an Ethiopian
 * business may buy any marketplace and pay with Chapa, card or bank transfer;
 * any other business may buy only cross-border marketplaces, by card.
 * Throws a 403 HttpError when the purchase is not allowed.
 */
export function assertCountryAllowsPurchase(
  countryCode: string | null | undefined,
  input: { marketplaces?: readonly string[]; gateway?: PackagePaymentGateway },
) {
  const refusal = countryPurchaseRefusal(countryCode, input);
  if (refusal) fail(403, refusal);
}

/** Loads the company's registered country and applies {@link assertCountryAllowsPurchase}. */
export async function assertCompanyCountryAllowsPurchase(
  client: Client,
  companyId: string,
  input: { marketplaces?: readonly string[]; gateway?: PackagePaymentGateway },
) {
  const company = await client.company.findUnique({ where: { id: companyId }, select: { countryCode: true } });
  if (!company) return fail(404, "Company not found.");
  assertCountryAllowsPurchase(company.countryCode, input);
}
