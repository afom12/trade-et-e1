# Seller free trial API

Added 2026-11-12. See `docs/prd/feature-seller-free-trial.md` for the rules and `docs/architecture/seller-trial-settings-schema.md` for storage.

## `GET /api/seller-trial`

Public, read-only. The trial per marketplace, as shown to every visitor in the Sell journey and onboarding.

```json
{
  "settings": {
    "INTERNATIONAL_B2B": { "enabled": true, "days": 365, "posts": 5 },
    "AFRICA_B2B": { "enabled": true, "days": 365, "posts": 5 },
    "LOCAL_B2B": { "enabled": true, "days": 365, "posts": 5 },
    "LOCAL_SHOP": { "enabled": true, "days": 365, "posts": 5 },
    "GLOBAL_MARKET": { "enabled": false, "days": 365, "posts": 5 }
  }
}
```

Cached by browsers for 60 seconds (`Cache-Control: public, max-age=60, stale-while-revalidate=300`). Posting rules are always checked on the server with the current values.

## `GET /api/admin/seller-trial`

Admin only (`401` signed out, `403` not an admin). Returns `settings` (current values), `defaults` (`DEFAULT_TRIAL_SETTINGS`), `limits` (`{ minDays: 1, maxDays: 3650, minPosts: 1, maxPosts: 1000 }`) and `saved` (per saved marketplace: `updatedAt`, `updatedById`).

## `PUT /api/admin/seller-trial`

Admin only. Saves one or more marketplaces; marketplaces left out keep their values.

```json
{ "rules": [{ "marketplace": "LOCAL_SHOP", "enabled": true, "days": 30, "posts": 2 }] }
```

Validation (zod): `marketplace` is one of the five marketplace codes, at most once each; `days` is an integer 1–3650; `posts` is an integer 1–1000. Invalid input returns `400` with the first problem. Rows are upserted in one transaction, with the admin recorded in `updatedById`; the settings cache is expired at once. Returns `{ "settings": … }` with the new values. If the table is missing (migration not applied), returns `500` saying so.

Changes apply to every seller immediately, including those already in their trial: shortening the length or lowering the posts can end a running trial. Posts already made stay up.
