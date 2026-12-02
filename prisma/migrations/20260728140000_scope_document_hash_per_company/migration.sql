-- The fileHash uniqueness was global, so two different companies uploading a
-- byte-identical document (a blank template, the same standard form) would
-- collide. Scope it per company instead.
--
-- Safe to run: the company_documents table has no rows yet.

-- DropIndex
DROP INDEX IF EXISTS "CompanyDocument_fileHash_key";

-- CreateIndex
CREATE UNIQUE INDEX "CompanyDocument_companyId_fileHash_key" ON "CompanyDocument"("companyId", "fileHash");
