import { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { effectiveStatus, marketplaces as ALL_MARKETPLACES, type Marketplace } from "@/lib/new-pkgcontroller/policy";
import { withScopedLock } from "@/lib/new-pkgcontroller/locking";
import {
  marketplaceAllowance,
  postingAccess,
  postingBlock,
  type MarketplaceAllowance,
  type MarketplacePostingAccess,
} from "@/lib/marketplace-allowance";
import {
  DEFAULT_TRIAL_SETTINGS,
  trialAllowance,
  trialState,
  type SellerTrialState,
  type TrialSettings,
} from "@/lib/seller-trial";
import { getTrialSettings } from "@/lib/seller-trial-settings";

type Client = Prisma.TransactionClient | typeof prisma;

/** Legacy package tracks that count as "already had a package" for a marketplace's trial. */
const LEGACY_TRIAL_TRACKS: Record<Marketplace, Array<"INTERNATIONAL_B2B" | "LOCAL_B2B" | "LOCAL_SHOP" | "AFRICA_B2B" | "ALL_ACCESS">> = {
  INTERNATIONAL_B2B: ["INTERNATIONAL_B2B", "ALL_ACCESS"],
  AFRICA_B2B: ["AFRICA_B2B", "ALL_ACCESS"],
  LOCAL_B2B: ["LOCAL_B2B", "ALL_ACCESS"],
  LOCAL_SHOP: ["LOCAL_SHOP", "ALL_ACCESS"],
  // Global Market has no legacy track of its own.
  GLOBAL_MARKET: ["ALL_ACCESS"],
};

/** The admin's trial settings; test doubles without the settings table use the defaults. */
async function trialSettingsFor(client: Client): Promise<TrialSettings> {
  const table = (client as unknown as { sellerTrialSetting?: { findMany?: unknown } }).sellerTrialSetting;
  return table && typeof table.findMany === "function" ? getTrialSettings() : DEFAULT_TRIAL_SETTINGS;
}

/** Legacy seller packages (UserSubscription) cover only their own track's marketplace. */
const LEGACY_TRACK_MARKETPLACE = { INTERNATIONAL_B2B: "INTERNATIONAL_B2B", LOCAL_B2B: "LOCAL_B2B" } as const;

/**
 * Slots used on the marketplace during the current package term. Every post
 * made in the term counts, including posts archived or deleted since, because
 * the seller_post_usage ledger is append-only.
 */
async function countUsedSlots(companyId: string, marketplace: Marketplace, termStart: Date | null, client: Client): Promise<number> {
  if (!termStart) return 0;
  const delegate = (client as unknown as Record<string, unknown>).sellerPostUsage as
    | { count: (args: unknown) => Promise<number> }
    | undefined;
  if (delegate && typeof delegate.count === "function") {
    return delegate.count({ where: { companyId, marketplace, createdAt: { gte: termStart } } });
  }
  const raw = client as unknown as { $queryRawUnsafe?: <T>(q: string, ...args: unknown[]) => Promise<T> };
  if (typeof raw.$queryRawUnsafe === "function") {
    const rows = await raw.$queryRawUnsafe<Array<{ count: number }>>(
      `SELECT count(*)::int as count FROM seller_post_usage WHERE "companyId" = $1 AND "marketplace" = $2 AND "createdAt" >= $3`,
      companyId,
      marketplace,
      termStart,
    );
    return rows?.[0]?.count ?? 0;
  }
  return 0;
}

/**
 * An upgrade continues the term of the package(s) it replaced, so posts made
 * under them still count against the upgraded allowance. A renewal or a new
 * purchase starts a fresh term. Follows chains of upgrades (a few levels).
 */
async function withUpgradeTermStart<T extends { startDate: Date | null; replacesSubscriptionIds: string[] }>(
  rows: T[],
  client: Client,
): Promise<T[]> {
  if (!rows.some((row) => row.replacesSubscriptionIds.length)) return rows;
  const startOf = new Map<string, { startDate: Date | null; replaces: string[] }>();
  let pending = [...new Set(rows.flatMap((row) => row.replacesSubscriptionIds))];
  for (let depth = 0; pending.length && depth < 5; depth++) {
    const found = await client.newPkgSubscription.findMany({
      where: { id: { in: pending } },
      select: { id: true, startDate: true, replacesSubscriptionIds: true },
    });
    for (const row of found) startOf.set(row.id, { startDate: row.startDate, replaces: row.replacesSubscriptionIds });
    pending = [...new Set(found.flatMap((row) => row.replacesSubscriptionIds))].filter((id) => !startOf.has(id));
  }
  const earliest = (ids: string[], seen = new Set<string>()): number => {
    let min = Infinity;
    for (const id of ids) {
      if (seen.has(id)) continue;
      seen.add(id);
      const row = startOf.get(id);
      if (!row) continue;
      if (row.startDate) min = Math.min(min, row.startDate.getTime());
      min = Math.min(min, earliest(row.replaces, seen));
    }
    return min;
  };
  return rows.map((row) => {
    const replacedStart = earliest(row.replacesSubscriptionIds);
    if (!Number.isFinite(replacedStart) || (row.startDate && row.startDate.getTime() <= replacedStart)) return row;
    return { ...row, startDate: new Date(replacedStart) };
  });
}

/**
 * Whether the company has ever had an approved package for the marketplace:
 * Package Manager, or a legacy package of the same track (or All Access).
 */
async function hadPackageFor(companyId: string, marketplace: Marketplace, client: Client): Promise<boolean> {
  const [newPkg, legacy] = await Promise.all([
    client.newPkgSubscription.findFirst({
      where: { companyId, marketplaces: { has: marketplace }, approvedAt: { not: null } },
      select: { id: true },
    }),
    client.userSubscription.findFirst({
      where: {
        companyId,
        status: { in: ["ACTIVE", "EXPIRED"] },
        package: { track: { in: LEGACY_TRIAL_TRACKS[marketplace] }, audience: "SELLER" },
      },
      select: { id: true },
    }),
  ]);
  return Boolean(newPkg || legacy);
}

/**
 * Free trials on the trial marketplaces no package covers. The window starts
 * when the company was created. Test doubles without a company lookup have no trial.
 */
async function loadTrials(
  companyId: string,
  uncovered: Marketplace[],
  now: Date,
  client: Client,
  settings: TrialSettings,
): Promise<Partial<Record<Marketplace, SellerTrialState | null>>> {
  if (!uncovered.length) return {};
  const companies = (client as unknown as { company?: { findUnique?: unknown } }).company;
  if (!companies || typeof companies.findUnique !== "function") return {};
  const company = await client.company.findUnique({ where: { id: companyId }, select: { createdAt: true } });
  if (!company) return {};
  const states = await Promise.all(
    uncovered.map(async (marketplace) =>
      [
        marketplace,
        trialState(company.createdAt, !(await hadPackageFor(companyId, marketplace, client)), now, settings[marketplace]),
      ] as const,
    ),
  );
  return Object.fromEntries(states);
}

type Allowances = {
  allowances: Record<Marketplace, MarketplaceAllowance>;
  trials: Partial<Record<Marketplace, SellerTrialState | null>>;
};

async function loadAllowances(companyId: string, now: Date, client: Client, settings?: TrialSettings): Promise<Allowances> {
  const [rows, legacy] = await Promise.all([
    client.newPkgSubscription.findMany({
      where: { companyId, status: "ACTIVE", startDate: { lte: now }, OR: [{ endDate: null }, { endDate: { gt: now } }] },
      select: {
        status: true, startDate: true, endDate: true, marketplaces: true, services: true, maxListings: true,
        replacesSubscriptionIds: true,
      },
    }),
    client.userSubscription.findMany({
      where: {
        companyId,
        status: "ACTIVE",
        endDate: { gt: now },
        package: { audience: "SELLER", isActive: true, track: { in: ["INTERNATIONAL_B2B", "LOCAL_B2B"] } },
      },
      select: { startDate: true, endDate: true, package: { select: { track: true, maxListings: true, sellerCanPostProducts: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const live = await withUpgradeTermStart(rows.filter((row) => effectiveStatus(row, now) === "ACTIVE"), client);
  const allowances = Object.fromEntries(
    ALL_MARKETPLACES.map((marketplace) => [marketplace, marketplaceAllowance(live, marketplace)]),
  ) as Record<Marketplace, MarketplaceAllowance>;

  // Package Manager is authoritative; a legacy package only applies to its own
  // track's marketplace when no Package Manager package covers it.
  for (const track of ["INTERNATIONAL_B2B", "LOCAL_B2B"] as const) {
    const marketplace = LEGACY_TRACK_MARKETPLACE[track];
    if (allowances[marketplace].hasPackage) continue;
    const latest = legacy.find((s) => s.package.track === track && (s.package.sellerCanPostProducts ?? true));
    if (latest) {
      allowances[marketplace] = {
        hasPackage: true,
        maxListings: latest.package.maxListings ?? 50,
        expiresAt: latest.endDate,
        termStart: latest.startDate,
      };
    }
  }

  // Marketplaces with the trial switched on that no package covers: the free trial may.
  const trialSettings = settings ?? (await trialSettingsFor(client));
  const uncovered = ALL_MARKETPLACES.filter(
    (marketplace) => trialSettings[marketplace].enabled && !allowances[marketplace].hasPackage,
  );
  const trials = await loadTrials(companyId, uncovered, now, client, trialSettings);
  for (const marketplace of uncovered) {
    const fromTrial = trialAllowance(trials[marketplace] ?? null);
    if (fromTrial) allowances[marketplace] = fromTrial;
  }
  return { allowances, trials };
}

const trialFor = (marketplace: Marketplace, trials: Allowances["trials"]) => trials[marketplace] ?? null;

/** Posting access for every marketplace (Post Product overview). */
export async function getMarketplacePostingAccess(
  companyId: string,
  now = new Date(),
  client: Client = prisma,
  /** Trial settings to use instead of the admin's (tests). */
  settings?: TrialSettings,
): Promise<Record<Marketplace, MarketplacePostingAccess>> {
  const { allowances, trials } = await loadAllowances(companyId, now, client, settings);
  const counts = await Promise.all(
    ALL_MARKETPLACES.map((marketplace) => countUsedSlots(companyId, marketplace, allowances[marketplace].termStart, client)),
  );
  return Object.fromEntries(
    ALL_MARKETPLACES.map((marketplace, i) => [marketplace, postingAccess(allowances[marketplace], counts[i], trialFor(marketplace, trials))]),
  ) as Record<Marketplace, MarketplacePostingAccess>;
}

/** Posting access for one marketplace (create / restore APIs). */
export async function getPostingAccessFor(
  companyId: string,
  marketplace: Marketplace,
  now = new Date(),
  client: Client = prisma,
  /** Trial settings to use instead of the admin's (tests). */
  settings?: TrialSettings,
): Promise<MarketplacePostingAccess> {
  const { allowances, trials } = await loadAllowances(companyId, now, client, settings);
  const used = await countUsedSlots(companyId, marketplace, allowances[marketplace].termStart, client);
  return postingAccess(allowances[marketplace], used, trialFor(marketplace, trials));
}

export type PostUsage = {
  companyId: string;
  marketplace: Marketplace;
  productType: "B2B" | "LOCAL";
  productId: string;
  action: "CREATE" | "RESTORE";
  userId: string | null;
};

/** Whether the company's free trial on the marketplace is running (lets a trial company edit its trial post). */
export async function isTrialActive(
  companyId: string,
  marketplace: Marketplace,
  now = new Date(),
  client: Client = prisma,
  settings?: TrialSettings,
): Promise<boolean> {
  const access = await getPostingAccessFor(companyId, marketplace, now, client, settings);
  return access.trial?.status === "ACTIVE";
}

/** Records that a post used a slot. Call inside the posting lock, in the same transaction as the post. */
export function recordPostUsage(tx: Prisma.TransactionClient, usage: PostUsage) {
  return tx.sellerPostUsage.create({ data: usage });
}

/**
 * Restoring an archived post needs a slot only when its slot was used before
 * the current package term (or never recorded). A post made in this term
 * already used its slot, so restoring it is free.
 */
export async function restoreNeedsSlot(
  tx: Prisma.TransactionClient,
  productId: string,
  access: MarketplacePostingAccess,
): Promise<boolean> {
  if (!access.termStart) return true;
  const used = await tx.sellerPostUsage.findFirst({
    where: { productId, createdAt: { gte: access.termStart } },
    select: { id: true },
  });
  return !used;
}

/**
 * Runs `work` while holding the company's posting lock for the marketplace,
 * so the allowance check and the insert cannot race with a parallel post.
 */
export function withPostingLock<T>(companyId: string, marketplace: Marketplace, work: (tx: Prisma.TransactionClient) => Promise<T>) {
  return withScopedLock(`posting:${companyId}:${marketplace}`, work);
}

/**
 * Whether an archived post may be restored. It needs a live package for its
 * marketplace, and a free slot when its slot was used before the current term.
 * When `usesSlot` is true the caller records a RESTORE usage row.
 */
export async function checkRestore(
  tx: Prisma.TransactionClient,
  companyId: string,
  marketplace: Marketplace,
  productId: string,
): Promise<{ blocked: { code: string; message: string } | null; usesSlot: boolean }> {
  const access = await getPostingAccessFor(companyId, marketplace, new Date(), tx);
  if (!access.canPost) return { blocked: postingBlock(marketplace, access), usesSlot: false };
  const usesSlot = await restoreNeedsSlot(tx, productId, access);
  return { blocked: usesSlot ? postingBlock(marketplace, access) : null, usesSlot };
}
