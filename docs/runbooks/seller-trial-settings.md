# Seller free trial settings

Admins manage the trial in **Package Manager → Free trial** (`/dashboard/package-manager?tab=free-trial`).

## Deploying

1. Apply migration `20261112120000_add_seller_trial_settings` to production against `DIRECT_URL` (`npx prisma migrate deploy`). It only creates the empty table `seller_trial_settings`. The build does not run migrations.
2. Deploy. With the table empty, every marketplace uses the defaults (365 days, 5 posts; Global Market off), the same as before.

Deploying before the migration is safe: the site uses the defaults and the admin screen shows an error when saving.

## Changing the trial

Switch a marketplace on or off, set its days and posts, and press **Save**. The change applies to every seller at once, including those in their trial. The screen warns when a change shortens or ends trials.

## Undoing a change

Use **Use default** on the marketplace, then **Save**, or set the previous values again. Each row shows when it was last saved; `updatedById` in `seller_trial_settings` records which admin saved it.

## Checking

- `GET /api/seller-trial` shows the values sellers see (browsers may cache it for up to 60 seconds).
- A seller's limit on a marketplace appears in My Listings and Post Product.
