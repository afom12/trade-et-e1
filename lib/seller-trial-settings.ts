import { unstable_cache } from "next/cache";
import { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { DEFAULT_TRIAL_SETTINGS, normalizeTrialSettings, type TrialSettings } from "@/lib/seller-trial";

/** Revalidated when an admin saves the trial settings (app/api/admin/seller-trial). */
export const TRIAL_SETTINGS_CACHE_TAG = "seller-trial-settings";

type SettingsClient = Pick<typeof prisma, "sellerTrialSetting">;

/**
 * The admin's trial settings, straight from the database. Marketplaces without
 * a saved row use the defaults. If the table does not exist yet (migration not
 * applied), every marketplace uses the defaults, so the site keeps working.
 */
export async function readTrialSettings(client: SettingsClient = prisma): Promise<TrialSettings> {
  try {
    const rows = await client.sellerTrialSetting.findMany({
      select: { marketplace: true, enabled: true, days: true, posts: true },
    });
    return normalizeTrialSettings(rows);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2021") {
      return DEFAULT_TRIAL_SETTINGS;
    }
    throw error;
  }
}

const cachedTrialSettings = unstable_cache(() => readTrialSettings(), ["seller-trial-settings"], {
  tags: [TRIAL_SETTINGS_CACHE_TAG],
  // Saving revalidates at once; this only bounds staleness if that is missed.
  revalidate: 300,
});

/**
 * The trial settings every posting check uses. Cached, so checks do not query
 * the database each time; refreshed as soon as an admin saves. Outside a Next.js
 * request (scripts, unit tests) it reads the database directly.
 */
export async function getTrialSettings(): Promise<TrialSettings> {
  try {
    return await cachedTrialSettings();
  } catch (error) {
    if (error instanceof Error && /incrementalCache/i.test(error.message)) return readTrialSettings();
    throw error;
  }
}
