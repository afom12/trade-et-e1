-- CreateEnum
CREATE TYPE "PackageAudience" AS ENUM ('SELLER', 'BUYER');

-- DropIndex
DROP INDEX "service_packages_track_isActive_idx";

-- AlterTable
ALTER TABLE "service_packages" ADD COLUMN "audience" "PackageAudience" NOT NULL DEFAULT 'SELLER';

-- AlterTable
ALTER TABLE "user_subscriptions" ADD COLUMN "paymentReference" TEXT;

-- CreateTable
CREATE TABLE "supplier_access_grants" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "grantedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "supplier_access_grants_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "supplier_access_grants_userId_idx" ON "supplier_access_grants"("userId");

-- CreateIndex
CREATE INDEX "supplier_access_grants_companyId_idx" ON "supplier_access_grants"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "supplier_access_grants_userId_companyId_key" ON "supplier_access_grants"("userId", "companyId");

-- CreateIndex
CREATE INDEX "service_packages_track_audience_isActive_idx" ON "service_packages"("track", "audience", "isActive");

-- AddForeignKey
ALTER TABLE "supplier_access_grants" ADD CONSTRAINT "supplier_access_grants_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "supplier_access_grants" ADD CONSTRAINT "supplier_access_grants_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "supplier_access_grants" ADD CONSTRAINT "supplier_access_grants_grantedByUserId_fkey" FOREIGN KEY ("grantedByUserId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
