# Aviation Hub Operations

## Configuration
| Variable | Purpose |
| --- | --- |
| `AVIATION_ADMIN_EMAIL` | Recipient of new-submission alerts. Falls back to `ADMIN_EMAIL`, then `SMTP_USER` / `GMAIL`. |
| SMTP / `GMAIL` + `GENPASSWORD` | Existing transactional email transport. Without it, submissions are still saved and `emailDeliveryError` is set. |
| `APPWRITE_*` | Existing storage bucket used for uploaded documents. |

## Deploying
1. Inspect `prisma/migrations/20261009120000_add_aviation_hub/migration.sql`.
   It is additive only (see `docs/architecture/aviation-hub-schema.md`).
2. Run `prisma migrate deploy` against `DIRECT_URL`. Never use
   `migrate dev` or `migrate reset`.
3. Set `AVIATION_ADMIN_EMAIL` in the environment.
4. The hub image is `public/images/hubs/aviation-hub.jpg`. When replacing it,
   use a **new filename** and update `features/home/data/business-hubs.json`
   and `AVIATION_HUB_IMAGE`; Next.js caches optimised images for 24 hours.

## Daily moderation
1. Open `/dashboard/aviation` (sidebar: "Aviation & Aircraft"). The default
   view shows `PENDING` submissions.
2. Check the documents and contact details independently before approving.
3. **List offer**: use "Approve & publish listing", then fill in public
   details only. Never put owner email or phone in the title or summary.
4. **Find/Need** and **Ask question**: contact the parties, make the
   introduction offline, then mark the submission Approved or Closed.
5. To take a listing down, use "Archive (unpublish)". Listings are never
   deleted.

## Troubleshooting
- **No admin emails:** look for `[email:aviation.admin-notify]` in the server
  logs and for `emailDeliveryError` on the submission card.
- **Upload failures (502):** check the Appwrite credentials and bucket quota.
  The visitor can resubmit without attachments.
- **Visitors getting 429:** the IP limit is 5 per 10 minutes, shared by
  everyone behind the same NAT.

## Sample listings
`npm run db:seed:aviation` inserts 16 approved sample listings from
`prisma/seed-data/aviation-listings.json`, covering every category. The seed
only adds rows: fixed ids, `skipDuplicates`, and no updates or deletes, so it
is safe to re-run. Every sample summary starts with "Sample listing." Archive
the samples from `/dashboard/aviation` before real launch, because they carry
the "Verified by admin" badge.

Sample listing photos live in `public/images/aviation/listings/<listing id>.jpg`.
They are 1200×800 crops from Unsplash, free to use under the Unsplash License.
Re-running the seed only sets a sample's photo while that listing still uses
the shared hub image, so photos changed in the admin dashboard are kept.
