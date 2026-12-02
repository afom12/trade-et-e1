# Seller trial settings schema

Added 2026-11-12. Lets admins manage the seller free trial per marketplace from **Package Manager → Free trial** instead of code constants.

## Table `seller_trial_settings` (`SellerTrialSetting`)

| Column | Type | Notes |
|---|---|---|
| `marketplace` | `TEXT`, primary key | Package Manager marketplace code: `INTERNATIONAL_B2B`, `AFRICA_B2B`, `LOCAL_B2B`, `LOCAL_SHOP` or `GLOBAL_MARKET`. Validated by the admin API. |
| `enabled` | `BOOLEAN` | Whether the marketplace offers the trial. |
| `days` | `INTEGER` | Trial length, from company creation. 1–3650. |
| `posts` | `INTEGER` | Free posts on the marketplace. 1–1000. |
| `updatedAt` | `TIMESTAMP(3)` | Last save. |
| `updatedById` | `TEXT`, nullable | Admin user who saved it last (no foreign key, so deleting a user never touches settings). |

At most one row per marketplace. A marketplace **without a row uses `DEFAULT_TRIAL_SETTINGS`** in `lib/seller-trial.ts`: on, 365 days, 5 posts, except Global Market, which is off.

## Migration and data impact

`20261112120000_add_seller_trial_settings` creates the table only. **Additive**: no existing table, column or row changes, and nothing is inserted. Until an admin saves, the table is empty and behaviour is unchanged.

If the code is deployed **before** the migration is applied, `readTrialSettings` catches Prisma `P2021` (table missing) and uses the defaults, so posting keeps working. Saving in the admin screen fails with a clear message until the migration is applied.

## How the settings are read

- **Server:** `getTrialSettings()` (`lib/seller-trial-settings.ts`) wraps `readTrialSettings()` in `unstable_cache` with tag `seller-trial-settings` and a 5-minute safety revalidation. Saving calls `revalidateTag("seller-trial-settings", { expire: 0 })`, so every posting check uses the new values from the next request. Posting checks therefore don't add a database query each time.
- **Posting check:** `lib/marketplace-posting-access.ts` applies the trial only on marketplaces whose trial is on and that no package covers. The trial state (`SellerTrialState`) carries its `posts`, so messages and limits use the marketplace's own number.
- **Browser:** the Sell journey and onboarding form call `useTrialSettings()` (`lib/use-trial-settings.ts`), which reads `GET /api/seller-trial` once per page and shows the defaults until it arrives.
- **Onboarding:** `POST /api/onboarding/company` only lets the trial skip payment when a chosen marketplace has its trial on now.

Settings apply live: the trial is computed from each company's creation date and the current settings, so a change reaches every seller, including those already in their trial.
