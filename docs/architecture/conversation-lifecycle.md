# Conversation lifecycle architecture

Lead-backed message threads remain the canonical conversation records. This preserves all existing lead IDs, replies, email links, and dashboard integrations while adding participant visibility and privileged-access auditing.

`ConversationParticipantState` stores `hiddenAt`, `archivedAt`, and `lastReadAt` independently for each user and lead. Hiding never mutates the lead or its replies and never hides the counterparty's copy. A new incoming message clears the recipient's `hiddenAt` value.

`ConversationAuditEvent` is append-only application evidence for user visibility changes, administrator history review, and future legal-hold operations. Administrator review requires a reason. Application code exposes no audit-event update or delete operation.

Administrative lead removal is implemented as status closure. Physical deletion of leads and their chat replies is not part of the operational API.

Authenticated product inquiries reuse an existing `NEW`, `CONTACTED`, or `IN_PROGRESS` lead when buyer, resolved supplier, B2B/local product, and product type match. `CLOSED` and `CONVERTED` records are never reused. Existing duplicates remain unchanged and can be reconciled separately after a reviewed data-migration plan.

## Migration data impact

Migration `20260915190000_add_conversation_lifecycle` creates two tables, one enum, indexes, and foreign keys. It does not update or delete existing rows. Participant state is created lazily.
