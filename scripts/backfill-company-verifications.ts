/**
 * Creates the missing CompanyVerification row for companies that were
 * onboarded before the verification record was being created.
 *
 * Onboarding set Company.status = PENDING_VERIFICATION but never inserted the
 * matching CompanyVerification row, so those companies showed as NOT_SUBMITTED
 * in the admin review queue with no submittedAt date.
 *
 *   npx tsx scripts/backfill-company-verifications.ts          # dry run
 *   npx tsx scripts/backfill-company-verifications.ts --apply  # write changes
 */
import "dotenv/config";
import prisma from "../lib/prisma";

async function main() {
  const apply = process.argv.includes("--apply");

  const missing = await prisma.company.findMany({
    where: { verification: null },
    select: { id: true, displayName: true, status: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });

  if (missing.length === 0) {
    console.log("✓ Every company already has a verification record — nothing to do.");
    return;
  }

  console.log(`Found ${missing.length} company(ies) with no verification record:\n`);
  for (const c of missing) {
    // Companies that were submitted for review should land IN_REVIEW; drafts stay NOT_SUBMITTED.
    const wasSubmitted = c.status === "PENDING_VERIFICATION";
    console.log(
      `  ${c.displayName}  [${c.status}]  ->  ${wasSubmitted ? "IN_REVIEW (submitted)" : "NOT_SUBMITTED"}`
    );
  }

  if (!apply) {
    console.log(`\nDry run — no changes written. Re-run with --apply to create these records.`);
    return;
  }

  let created = 0;
  for (const c of missing) {
    const wasSubmitted = c.status === "PENDING_VERIFICATION";
    await prisma.companyVerification.create({
      data: {
        companyId: c.id,
        status: wasSubmitted ? "IN_REVIEW" : "NOT_SUBMITTED",
        // Best available approximation: the company was submitted at onboarding.
        submittedAt: wasSubmitted ? c.createdAt : null,
      },
    });
    created += 1;
  }

  console.log(`\n✓ Created ${created} verification record(s).`);
}

main()
  .catch((e) => {
    console.error("✗ FAILED:", e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
