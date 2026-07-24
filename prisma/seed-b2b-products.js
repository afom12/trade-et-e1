const { PrismaClient } = require("../app/generated/prisma");
const fs = require("fs");
const path = require("path");

const prisma = new PrismaClient();
const jsonPath = path.join(__dirname, "..", "files", "b2b-products.json");

async function seed() {
  console.log("🌱 Starting B2B Products Database Seed...");
  try {
    if (!fs.existsSync(jsonPath)) {
      console.error("❌ files/b2b-products.json not found!");
      process.exit(1);
    }

    const rawData = fs.readFileSync(jsonPath, "utf-8");
    const products = JSON.parse(rawData);

    console.log(`📦 Found ${products.length} B2B products in JSON catalog.`);

    let createdCount = 0;
    for (const item of products) {
      const existing = await prisma.b2bProduct.findFirst({
        where: {
          OR: [
            { legacyId: Number(item.id) },
            { productName: item.productName, contact: item.contact },
          ],
        },
      });

      if (!existing) {
        await prisma.b2bProduct.create({
          data: {
            legacyId: Number(item.id),
            productName: item.productName.trim(),
            description: item.description || null,
            quality: item.quality || "Standard",
            transaction: item.transaction === "Buyer" ? "BUYER_RFQ" : "SELLER_LISTING",
            categoryId: item.categoryId ? Number(item.categoryId) : 1,
            price: item.price || "",
            quantity: item.quantity || "1 container",
            location: item.location || "Addis Ababa, Ethiopia",
            image: item.image || null,
            paymentTerm: item.paymentTerm || "LC / Escrow",
            contact: item.contact ? item.contact.trim() : "+251904944444",
            email: item.email || "customerservice@tradethiopia.com",
            status: item.status === "Pending" ? "PENDING" : item.status === "Rejected" ? "REJECTED" : "APPROVED",
            createdAt: item.createdAt ? new Date(item.createdAt) : new Date(),
            updatedAt: item.updatedAt ? new Date(item.updatedAt) : new Date(),
          },
        });
        createdCount++;
      }
    }

    console.log(`✅ Successfully seeded ${createdCount} new B2B products into Neon PostgreSQL!`);
  } catch (err) {
    console.error("❌ Seed Error:", err);
  } finally {
    await prisma.$disconnect();
  }
}

seed();
