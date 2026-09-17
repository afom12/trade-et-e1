-- Data impact: additive only. Existing message bodies and timestamps remain unchanged.
ALTER TABLE "lead_replies" ADD COLUMN "editedAt" TIMESTAMP(3);

CREATE TABLE "message_revisions" (
  "id" TEXT NOT NULL,
  "leadReplyId" TEXT NOT NULL,
  "editorUserId" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "message_revisions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "message_revisions_leadReplyId_createdAt_idx" ON "message_revisions"("leadReplyId", "createdAt");
CREATE INDEX "message_revisions_editorUserId_createdAt_idx" ON "message_revisions"("editorUserId", "createdAt");
ALTER TABLE "message_revisions" ADD CONSTRAINT "message_revisions_leadReplyId_fkey" FOREIGN KEY ("leadReplyId") REFERENCES "lead_replies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "message_revisions" ADD CONSTRAINT "message_revisions_editorUserId_fkey" FOREIGN KEY ("editorUserId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
