import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env"), override: true });

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DIRECT_URL or DATABASE_URL is required.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

interface LocalProductSeedItem {
  id: string;
  title: string;
  price: string;
  category: string;
  location: string;
  condition: string;
  image: string;
  contact: string;
  verifiedSeller?: boolean;
  description?: string;
}

function locationParts(location: string) {
  const [city = "Addis Ababa", ...districtParts] = location.split(",");
  return {
    city: city.trim() || "Addis Ababa",
    district: districtParts.join(",").trim() || null,
  };
}

async function seed() {
  const jsonPath = path.resolve(process.cwd(), "files", "jiji-ethiopia-products.json");
  const products = JSON.parse(
    fs.readFileSync(jsonPath, "utf8"),
  ) as LocalProductSeedItem[];

  const rows = products.map((item, index) => {
    const { city, district } = locationParts(item.location);
    const parsedLegacyId = Number(item.id.match(/(\d+)$/)?.[1] ?? index + 1);

    return {
      legacyId: parsedLegacyId,
      title: item.title.trim(),
      description: item.description || null,
      track: "B2C_RETAIL" as const,
      category: item.category,
      district,
      city,
      condition: item.condition || "Brand New",
      price: item.price,
      currency: "ETB",
      image: item.image,
      contact: item.contact.trim(),
      isVerified: Boolean(item.verifiedSeller),
      status: "APPROVED" as const,
    };
  });

  let created = 0;
  const batchSize = 500;

  for (let offset = 0; offset < rows.length; offset += batchSize) {
    const result = await prisma.localProduct.createMany({
      data: rows.slice(offset, offset + batchSize),
      skipDuplicates: true,
    });
    created += result.count;
  }

  console.log(`Found ${products.length} local products in the JSON catalog.`);
  console.log(`Seeded ${created} new local products; existing legacy IDs were skipped.`);
}

seed()
  .catch((error) => {
    console.error("Local product seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
