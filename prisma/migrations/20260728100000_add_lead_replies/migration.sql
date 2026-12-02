-- CreateEnum
CREATE TYPE "LeadReplyAuthor" AS ENUM ('BUYER', 'SELLER', 'ADMIN');

-- CreateTable
CREATE TABLE "lead_replies" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "authorType" "LeadReplyAuthor" NOT NULL,
    "authorUserId" TEXT,
    "authorCompanyId" TEXT,
    "body" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_replies_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "lead_replies_leadId_createdAt_idx" ON "lead_replies"("leadId", "createdAt");

-- AddForeignKey
ALTER TABLE "lead_replies" ADD CONSTRAINT "lead_replies_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_replies" ADD CONSTRAINT "lead_replies_authorUserId_fkey" FOREIGN KEY ("authorUserId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_replies" ADD CONSTRAINT "lead_replies_authorCompanyId_fkey" FOREIGN KEY ("authorCompanyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;
