import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";

import { AVIATION_HUB_IMAGE } from "../features/aviation/aviation-config";
import { aviationListingCreateSchema } from "../lib/validation/aviation";

dotenv.config({ path: path.resolve(process.cwd(), ".env"), override: true });

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) throw new Error("DIRECT_URL or DATABASE_URL is required.");

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

/**
 * Inserts sample approved aviation listings. Additive and re-runnable: rows are
 * keyed by fixed ids and existing rows are skipped, never updated or removed.
 * Archive the samples from /dashboard/aviation before real launch.
 */
async function seed() {
  const source: Array<Record<string, unknown> & { id: string }> = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), "prisma", "seed-data", "aviation-listings.json"), "utf8"),
  );

  const now = new Date();
  const data = source.map(({ id, ...item }) => {
    const parsed = aviationListingCreateSchema.parse({ imageUrl: AVIATION_HUB_IMAGE, ...item });
    const { sourceSubmissionId: _unused, ...fields } = parsed;
    void _unused;
    return { id, ...fields, approvedAt: now };
  });

  const result = await prisma.aviationListing.createMany({ data, skipDuplicates: true });
  console.log(`Inserted ${result.count} aviation listings (${data.length - result.count} already existed).`);

  // Give earlier-seeded samples their own photo, but only where the image is
  // still the shared hub placeholder, so admin edits are never overwritten.
  let refreshed = 0;
  for (const row of data) {
    if (!row.imageUrl || row.imageUrl === AVIATION_HUB_IMAGE) continue;
    const updated = await prisma.aviationListing.updateMany({
      where: { id: row.id, imageUrl: AVIATION_HUB_IMAGE },
      data: { imageUrl: row.imageUrl },
    });
    refreshed += updated.count;
  }
  console.log(`Updated the image on ${refreshed} existing sample listings.`);
}

seed()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
