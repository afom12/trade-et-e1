# Admin approval notifications

B2B and local product approval/rejection decisions appear in the notification bell for active members of the listing company, or the posting user when no company is assigned. Notifications link to seller listings. Saving an unchanged moderation status does not resend the decision or email. Africa catalog records have no user/company recipient and are excluded.

Package Manager requests notify platform admins with a link to `/dashboard/package-manager?tab=requests`, which opens the **Requests & subscriptions** (approval) tab directly. Package Manager tabs are URL-driven (`?tab=packages|requests|sales|payments`). Alerts stored with the older `/dashboard/package-manager` link are rewritten to the approval-tab link when `GET /api/notifications` returns them; stored rows are not modified. Clicking a linked notification closes the bell popover and navigates. Replayed requests do not resend alerts. The Package Manager sidebar shows a pending request count and announces increases, refreshing every 30 seconds like Products. Counts include only PENDING NewPkgSubscription records.

Package Manager approval, rejection and cancellation create an in-app notification for the requesting user with a seller packages link. These notifications are saved in the decision transaction; idempotent decision retries do not create duplicates. Existing legacy subscription notifications remain supported.

Every newly created package subscription request creates its own admin header bell notification, including card checkout requests and legacy company package requests. Request alerts are stored in the same database transaction as the request. Replayed manual requests and resumed card checkouts do not create duplicate alerts. Package Manager requests link to Package Manager; legacy requests link to Subscriptions. The header bell refreshes when opened, in addition to its existing 30-second polling and focus refresh.

For platform admins, `GET /api/notifications` also recovers missing notifications for existing pending Package Manager and legacy subscription requests. It creates a per-user alert with a stable request/source/user key and preserves the request timestamp. Repeated reads skip existing keys, retaining read state. Non-admin feeds do not query pending package requests. Recovered entries link to their respective manager pages. This is additive and requires no schema migration. Pending requests with older random notification IDs may receive a one-time recovered alert. The feed response disables caching; failed loads show a retry message in the bell.

## Seller review notifications (2026-10-29)

| Event | Seller (in-app + email to the company address) | Admins (in-app) |
| --- | --- | --- |
| Documents sent for review (first time) | — | "Documents to review: {company}", "New verification request." |
| Documents re-uploaded after changes were requested | — | Same, "Re-uploaded after changes were requested." |
| Approved | "Your company is verified" | — |
| Ask for changes (decision `REJECTED`) | "Please update your documents" with the admin's reason; links to Documents; says the account keeps working | — |
| Escalated | "Verification escalated for review" | — |
| Locked | "Your seller account is locked" with the reason; email says nothing is deleted | "Seller locked: {company}" with the reason |
| Unlocked | "Your seller account is unlocked" / email "active again" | "Seller unlocked: {company}" |

Emails are best effort: a failed send never blocks the decision. Templates:
`companyVerificationDecisionEmail`, `sellerAccountLockedEmail`,
`sellerAccountUnlockedEmail` in `lib/email/templates.ts`.
