-- CreateEnum
DO $$ BEGIN
    CREATE TYPE "B2bProductStatus" AS ENUM ('DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'ARCHIVED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
    CREATE TYPE "B2bTransactionType" AS ENUM ('SELLER_LISTING', 'BUYER_RFQ', 'LEASING');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
    CREATE TYPE "LocalMarketTrack" AS ENUM ('B2C_RETAIL', 'B2B_WHOLESALE');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
    CREATE TYPE "LocalProductStatus" AS ENUM ('DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'ARCHIVED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateTable b2b_products
CREATE TABLE IF NOT EXISTS "b2b_products" (
    "id" TEXT NOT NULL,
    "legacyId" INTEGER,
    "slug" TEXT,
    "productName" TEXT NOT NULL,
    "description" TEXT,
    "quality" TEXT,
    "transaction" "B2bTransactionType" NOT NULL DEFAULT 'SELLER_LISTING',
    "categoryId" INTEGER,
    "price" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'ETB',
    "quantity" TEXT,
    "destination" TEXT,
    "location" TEXT DEFAULT 'Addis Ababa, Ethiopia',
    "images" JSONB NOT NULL DEFAULT '[]',
    "image" TEXT,
    "paymentTerm" TEXT,
    "contact" TEXT NOT NULL,
    "email" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT true,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "packageTier" TEXT NOT NULL DEFAULT 'FREE',
    "status" "B2bProductStatus" NOT NULL DEFAULT 'APPROVED',
    "userId" TEXT,
    "companyId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "b2b_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable local_products
CREATE TABLE IF NOT EXISTS "local_products" (
    "id" TEXT NOT NULL,
    "legacyId" INTEGER,
    "slug" TEXT,
    "track" "LocalMarketTrack" NOT NULL DEFAULT 'B2C_RETAIL',
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "description" TEXT,
    "brand" TEXT,
    "category" TEXT NOT NULL,
    "district" TEXT,
    "city" TEXT NOT NULL DEFAULT 'Addis Ababa',
    "region" TEXT DEFAULT 'Addis Ababa',
    "condition" TEXT DEFAULT 'Brand New',
    "price" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'ETB',
    "moq" TEXT,
    "unit" TEXT,
    "image" TEXT NOT NULL,
    "images" JSONB NOT NULL DEFAULT '[]',
    "contact" TEXT NOT NULL,
    "email" TEXT,
    "sellerCompany" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "status" "LocalProductStatus" NOT NULL DEFAULT 'APPROVED',
    "userId" TEXT,
    "companyId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "local_products_pkey" PRIMARY KEY ("id")
);

-- CreateIndexes for b2b_products
CREATE UNIQUE INDEX IF NOT EXISTS "b2b_products_legacyId_key" ON "b2b_products"("legacyId");
CREATE UNIQUE INDEX IF NOT EXISTS "b2b_products_slug_key" ON "b2b_products"("slug");
CREATE INDEX IF NOT EXISTS "b2b_products_status_createdAt_idx" ON "b2b_products"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "b2b_products_categoryId_status_idx" ON "b2b_products"("categoryId", "status");
CREATE INDEX IF NOT EXISTS "b2b_products_isFeatured_status_idx" ON "b2b_products"("isFeatured", "status");
CREATE INDEX IF NOT EXISTS "b2b_products_userId_idx" ON "b2b_products"("userId");
CREATE INDEX IF NOT EXISTS "b2b_products_companyId_idx" ON "b2b_products"("companyId");
CREATE INDEX IF NOT EXISTS "b2b_products_contact_idx" ON "b2b_products"("contact");

-- CreateIndexes for local_products
CREATE UNIQUE INDEX IF NOT EXISTS "local_products_legacyId_key" ON "local_products"("legacyId");
CREATE UNIQUE INDEX IF NOT EXISTS "local_products_slug_key" ON "local_products"("slug");
CREATE INDEX IF NOT EXISTS "local_products_track_status_createdAt_idx" ON "local_products"("track", "status", "createdAt");
CREATE INDEX IF NOT EXISTS "local_products_category_track_status_idx" ON "local_products"("category", "track", "status");
CREATE INDEX IF NOT EXISTS "local_products_district_status_idx" ON "local_products"("district", "status");
CREATE INDEX IF NOT EXISTS "local_products_userId_idx" ON "local_products"("userId");
CREATE INDEX IF NOT EXISTS "local_products_companyId_idx" ON "local_products"("companyId");
CREATE INDEX IF NOT EXISTS "local_products_contact_idx" ON "local_products"("contact");

-- AddForeignKeys
ALTER TABLE "b2b_products" ADD CONSTRAINT "b2b_products_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "b2b_products" ADD CONSTRAINT "b2b_products_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "local_products" ADD CONSTRAINT "local_products_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "local_products" ADD CONSTRAINT "local_products_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;
