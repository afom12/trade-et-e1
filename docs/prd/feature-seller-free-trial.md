# Free trial for new sellers

Status: on `main`. Admin-managed per marketplace since 2026-11-12.

## Purpose

A new seller can start selling without paying. They get 5 free posts on each of International B2B, Africa Regional, Local B2B and Local Market for their first year. After that they buy an existing Package Manager package to keep posting.

## Rules

| Rule | Value |
|---|---|
| Marketplaces | International B2B, Africa Regional, Local B2B and Local Market, each with its own separate trial (Local B2B and Local Market added 2026-11-11) |
| Posts | 5 per marketplace (it was 1 until 2026-11-11) |
| Length | 1 year (365 days) from when the seller account (company) is created. It was 7 days until 2026-11-11. |
| Card or payment | None needed |
| How often | Once per company: a company is created once, so it has one trial window |
| Who | Companies that never had an approved package for that marketplace |
| After 1 year | The trial is gone, used or not, and is never offered again to that company |
| After the trial post | The company cannot post again on that marketplace until it buys a package. Its posts stay up. |
| Paying | Existing Package Manager plans: Chapa (ETB) for Ethiopian businesses, Stripe (USD card) for everyone else |

By default Global Market has no trial; an admin can switch one on. Local B2B and Local Market are open only to businesses registered in Ethiopia, so their trials are too.

"Never had a package" counts Package Manager packages for the marketplace and legacy packages of the same track or All Access.

## Managed by admins (2026-11-12)

Admins manage the trial in **Package Manager → Free trial** (`/dashboard/package-manager?tab=free-trial`), separately for each marketplace:

| Setting | Range | Default |
|---|---|---|
| Offered (on or off) | — | On for International B2B, Africa Regional, Local B2B and Local Market; off for Global Market |
| Length | 1–3650 days (quick picks: 7, 30, 90, 180 days, 1 year) | 365 days |
| Free posts | 1–1000 | 5 |

- **The trial only unlocks posting.** It doesn't grant other package features.
- **Changes apply to everyone at once**, including sellers in their trial, because each trial is computed from the company's creation date and the current settings. Shortening the length or lowering the posts can end a running trial; the screen warns before saving. Posts already made stay up.
- **Per marketplace:** each marketplace keeps its own settings (one row per marketplace). Settings are cached and refreshed the moment an admin saves, so posting checks stay fast.
- **Seller-facing text follows the settings:** the Sell journey card, the business-details form, Post Product and My Listings show each marketplace's own days and posts ("2 free posts · 30 days · no payment needed").
- **Onboarding:** choosing the trial only skips payment while a chosen marketplace has its trial on.
- **Without saved settings** (or before the migration is applied) the defaults above apply.

Code: `lib/seller-trial.ts` (rules, defaults), `lib/seller-trial-settings.ts` (cached reads), `features/package-manager/trial-settings.tsx` (admin screen). API: `docs/api/seller-trial-api.md`. Storage: `docs/architecture/seller-trial-settings-schema.md`. Runbook: `docs/runbooks/seller-trial-settings.md`.

**Change on 2026-11-11: 7 days → 1 year, and 1 post → 5 posts per marketplace.** The trial is measured from each company's creation date, so the change also applies to existing companies. A company created within the past year that never had a package for that marketplace, and still has trial posts left, can post again. Companies that used their single trial post before the change get 4 more, because posts are counted against the new limit of 5.

## New seller journey with the trial

| Step | What the seller sees |
|---|---|
| Sell → Markets | Chooses marketplaces |
| Sell → Plans | For International B2B, Africa Regional, Local B2B and Local Market, a **Free trial** card ("5 free posts · 1 year · no payment needed") is first and pre-selected, above the paid plans |
| Sell → Review | Trial lines show **Free**. With nothing to pay, the button reads **Continue to business details** |
| Payment | Skipped when only the trial (or free plans) are chosen. Paid plans for other marketplaces are paid as usual |
| Business details | A **Free trial** notice. Submitting creates the account without payment |
| Post Product | "Free trial: 1 free … post, no payment needed. Your trial ends on …" |

The trial choice is stored in the browser under `trade_et_seller_trial_markets` (cleared with the package cart). It only allows the account to be created without payment: `POST /api/onboarding/company` accepts `freeTrial: true`. The trial itself applies to every new company from its creation date, whichever way the account was created.

## On Post Product

- **Trial running, post unused:** the post form, with the trial line above. The marketplace chooser shows "Free trial until …".
- **Trial post used:** "You've used your free trial post", with links to buy a package and to My Listings, and the date until which the post can be edited. The chooser shows "Trial post used".
- **Trial ended:** the package gate explains the trial has ended and the posts stay up. The chooser shows "Trial ended".

## Behaviour details

- **Review.** A trial post has no package behind it, so it goes to admin review (`PENDING`) like any unpaid post.
- **Editing** the trial post is allowed while the trial runs, then needs a package.
- **My Listings** (2026-11-12) shows the trial: "Free trial · *N* of *M* free posts left" with the end date, and **Post your first product** instead of "Unlock product posting". Before this, the page checked only for a paid package and told trial sellers to buy one.
- **Archive, restore, delete.** Archiving or deleting never gives the trial back. Restoring during the trial is free; after it, restoring needs a package.
- **Buying a package** replaces the trial on that marketplace: the package's own post limit applies.
- **Refusals** use the existing `PACKAGE_REQUIRED` code with a trial-specific message, so existing screens keep working.
- **No schema change.** The trial window comes from `Company.createdAt`; usage comes from the existing `seller_post_usage` ledger.
