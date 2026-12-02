import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdminApi } from "@/lib/require-admin";
import { marketplaces } from "@/lib/new-pkgcontroller/policy";
import { DEFAULT_TRIAL_SETTINGS, TRIAL_LIMITS } from "@/lib/seller-trial";
import { readTrialSettings, TRIAL_SETTINGS_CACHE_TAG } from "@/lib/seller-trial-settings";

const ruleSchema = z.object({
  marketplace: z.enum(marketplaces),
  enabled: z.boolean(),
  days: z.number().int().min(TRIAL_LIMITS.minDays).max(TRIAL_LIMITS.maxDays),
  posts: z.number().int().min(TRIAL_LIMITS.minPosts).max(TRIAL_LIMITS.maxPosts),
});

const updateSchema = z.object({
  rules: z
    .array(ruleSchema)
    .min(1)
    .max(marketplaces.length)
    .refine((rules) => new Set(rules.map((rule) => rule.marketplace)).size === rules.length, {
      message: "Each marketplace may appear only once.",
    }),
});

/** The current trial settings per marketplace, the defaults, and the limits (Package Manager → Free trial). */
export async function GET() {
  const auth = await requireAdminApi();
  if ("error" in auth) return auth.error;

  const [settings, rows] = await Promise.all([
    readTrialSettings(),
    prisma.sellerTrialSetting
      .findMany({ select: { marketplace: true, updatedAt: true, updatedById: true } })
      .catch(() => []),
  ]);
  return NextResponse.json({
    settings,
    defaults: DEFAULT_TRIAL_SETTINGS,
    limits: TRIAL_LIMITS,
    saved: Object.fromEntries(rows.map((row) => [row.marketplace, { updatedAt: row.updatedAt, updatedById: row.updatedById }])),
  });
}

/**
 * Saves trial settings for one or more marketplaces. Applied live: every
 * seller's trial is recalculated from these values on their next request.
 */
export async function PUT(request: Request) {
  const auth = await requireAdminApi();
  if ("error" in auth) return auth.error;

  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid trial settings." }, { status: 400 });
  }

  const updatedById = auth.session.user.id;
  try {
    await prisma.$transaction(
      parsed.data.rules.map(({ marketplace, enabled, days, posts }) =>
        prisma.sellerTrialSetting.upsert({
          where: { marketplace },
          create: { marketplace, enabled, days, posts, updatedById },
          update: { enabled, days, posts, updatedById },
        }),
      ),
    );
  } catch (error) {
    console.error("Saving trial settings failed:", error);
    return NextResponse.json(
      { error: "Couldn't save the trial settings. If this keeps happening, the trial settings migration may not be applied yet." },
      { status: 500 },
    );
  }

  // Every server instance reads fresh settings from the next request.
  revalidateTag(TRIAL_SETTINGS_CACHE_TAG, { expire: 0 });
  return NextResponse.json({ settings: await readTrialSettings() });
}
