import { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { postingBlock, type MarketplacePostingAccess } from "@/lib/marketplace-allowance";
import { getPostingAccessFor } from "@/lib/marketplace-posting-access";

type Client = Prisma.TransactionClient | typeof prisma;

/**
 * Local Market (LOCAL_SHOP) retail ads are package-only, with the same
 * per-marketplace allowance as every other marketplace: the sum of the live
 * LOCAL_SHOP packages' post limits caps the live (approved or pending, not
 * expired) retail ads. Without a package, the free trial gives its posts.
 */
export type LocalRetailAccess = Omit<MarketplacePostingAccess, "expiresAt" | "termStart">;

export async function getLocalRetailAccess(companyId: string, now = new Date(), client: Client = prisma): Promise<LocalRetailAccess> {
  const { canPost, used, maxListings, remaining, trial } = await getPostingAccessFor(companyId, "LOCAL_SHOP", now, client);
  return { canPost, used, maxListings, remaining, trial };
}

/** Why a retail ad can't be posted, or null when it can. */
export function retailPostingBlock(access: LocalRetailAccess): string | null {
  return postingBlock("LOCAL_SHOP", { ...access, expiresAt: null, termStart: null })?.message ?? null;
}
