-- Data impact: additive only. Existing leads and lead replies are unchanged.
-- Participant rows are created lazily when a user hides/restores a thread.

CREATE TYPE "ConversationAuditAction" AS ENUM (
  'USER_HIDDEN',
  'USER_RESTORED',
  'ADMIN_VIEWED',
  'LEGAL_HOLD_APPLIED',
  'LEGAL_HOLD_RELEASED'
);

CREATE TABLE "conversation_participant_states" (
  "id" TEXT NOT NULL,
  "leadId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "hiddenAt" TIMESTAMP(3),
  "archivedAt" TIMESTAMP(3),
  "lastReadAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "conversation_participant_states_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "conversation_audit_events" (
  "id" TEXT NOT NULL,
  "leadId" TEXT NOT NULL,
  "adminUserId" TEXT,
  "action" "ConversationAuditAction" NOT NULL,
  "reason" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "conversation_audit_events_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "conversation_participant_states_leadId_userId_key" ON "conversation_participant_states"("leadId", "userId");
CREATE INDEX "conversation_participant_states_userId_hiddenAt_idx" ON "conversation_participant_states"("userId", "hiddenAt");
CREATE INDEX "conversation_audit_events_leadId_createdAt_idx" ON "conversation_audit_events"("leadId", "createdAt");
CREATE INDEX "conversation_audit_events_adminUserId_createdAt_idx" ON "conversation_audit_events"("adminUserId", "createdAt");

ALTER TABLE "conversation_participant_states" ADD CONSTRAINT "conversation_participant_states_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "conversation_participant_states" ADD CONSTRAINT "conversation_participant_states_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "conversation_audit_events" ADD CONSTRAINT "conversation_audit_events_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "conversation_audit_events" ADD CONSTRAINT "conversation_audit_events_adminUserId_fkey" FOREIGN KEY ("adminUserId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
