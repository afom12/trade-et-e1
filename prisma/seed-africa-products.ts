import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env"), override: true });

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) throw new Error("DIRECT_URL or DATABASE_URL is required.");

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function seed() {
  const source = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), "files", "africa-marketplace-products.json"),
      "utf8",
    ),
  );

  const result = await prisma.africaProduct.createMany({
    data: source.map((item: any) => ({
      legacyId: String(item.id),
      title: item.title,
      price: item.price,
      category: item.category,
      country: item.country,
      countryCode: item.countryCode,
      flag: item.flag || null,
      image: item.image,
      seller: item.seller,
      productUrl: item.productUrl || null,
      moq: item.moq || null,
      description: item.description || null,
      // Explicit since the column default became PENDING (migration
      // 20261123090000): this curated seed set is published as before.
      status: "APPROVED" as const,
    })),
    skipDuplicates: true,
  });

  console.log(`Seeded ${result.count} new Africa products into PostgreSQL.`);
}

seed()
  .catch((error) => {
    console.error("Africa product seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
