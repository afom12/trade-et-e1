/**
 * Fills in Lead.targetCompanyId for inquiries that were captured before lead
 * routing was derived server-side.
 *
 * targetCompanyId used to be saved only if the buyer's form happened to send
 * it, so inquiries submitted from entry points that didn't pass the field were
 * stored with a null target and never appeared in the supplier's Leads Inbox.
 * The owning company is recovered here from the listing the lead points at.
 *
 * The inbox also matches on listing ownership at query time, so this script is
 * a data cleanup rather than a prerequisite — running it just makes the stored
 * rows consistent and keeps the denormalised column trustworthy.
 *
 *   npx tsx scripts/backfill-lead-routing.ts          # dry run
 *   npx tsx scripts/backfill-lead-routing.ts --apply  # write changes
 */
import "dotenv/config";
import prisma from "../lib/prisma";
import { resolveTargetCompanyId } from "../lib/lead-routing";

async function main() {
  const apply = process.argv.includes("--apply");

  const orphaned = await prisma.lead.findMany({
    where: {
      targetCompanyId: null,
      OR: [{ b2bProductId: { not: null } }, { localProductId: { not: null } }],
    },
    select: {
      id: true,
      name: true,
      itemRequested: true,
      createdAt: true,
      b2bProductId: true,
      localProductId: true,
      b2bProduct: { select: { productName: true } },
      localProduct: { select: { title: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  if (orphaned.length === 0) {
    console.log("✓ No unrouted leads with a linked listing — nothing to do.");
    return;
  }

  // Same resolver the live lead endpoint uses, so the backfill can never drift
  // from how new inquiries are routed.
  const resolved = await Promise.all(
    orphaned.map(async (lead) => ({
      lead,
      companyId: await resolveTargetCompanyId({
        b2bProductId: lead.b2bProductId,
        localProductId: lead.localProductId,
      }),
    }))
  );

  const fixable = resolved.filter((r) => r.companyId);
  // Listing exists but resolves to no company (seeded catalog rows, or a poster
  // in several companies). These have no supplier inbox and stay with admin.
  const unowned = resolved.length - fixable.length;

  console.log(`Found ${orphaned.length} unrouted lead(s); ${fixable.length} can be routed.\n`);

  const companyNames = new Map(
    (await prisma.company.findMany({ select: { id: true, displayName: true } })).map((c) => [
      c.id,
      c.displayName,
    ])
  );

  for (const { lead, companyId } of fixable) {
    const listing = lead.b2bProduct?.productName ?? lead.localProduct?.title ?? "unknown listing";
    console.log(
      `  ${lead.createdAt.toISOString().slice(0, 10)}  ${lead.name} — "${lead.itemRequested}"` +
        `\n      ${listing}  ->  ${companyNames.get(companyId!) ?? companyId}`
    );
  }

  if (unowned > 0) {
    console.log(
      `\n  (${unowned} lead(s) resolve to no owning company — left with the admin desk.)`
    );
  }

  if (!apply) {
    console.log(`\nDry run — no changes written. Re-run with --apply to route these leads.`);
    return;
  }

  let updated = 0;
  for (const { lead, companyId } of fixable) {
    await prisma.lead.update({ where: { id: lead.id }, data: { targetCompanyId: companyId } });
    updated += 1;
  }

  console.log(`\n✓ Routed ${updated} lead(s) to their supplier.`);
}

main()
  .catch((e) => {
    console.error("✗ FAILED:", e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
