# Conversation lifecycle API

## `PATCH /api/user/conversations/:leadId`

Authenticated participant endpoint. Body: `{ "action": "HIDE" | "RESTORE" }`. Hiding removes the thread only from the caller's inbox. Administrators cannot use this participant endpoint.

## `POST /api/admin/conversations/:leadId/history`

Administrator-only history review. Body: `{ "reason": "..." }`, minimum 10 characters. A successful request returns the retained lead, replies, and participant states and writes an `ADMIN_VIEWED` audit event containing the administrator ID and reason.

`GET /api/user/conversations` excludes only threads hidden by the requesting user. New incoming replies restore hidden threads for their recipients.

`GET /api/user/conversations?summary=1` returns only `{ success, totalUnread }`. It uses database counts rather than loading conversation rows and is the required endpoint for navigation badges.

The legacy administrator `DELETE /api/admin/leads` operation now performs a data-preserving archive by setting the lead status to `CLOSED`; it no longer physically deletes the lead or cascading replies.
