# Step C — Decorative entitlements: enforce or remove

Status: **active subscription boundaries enforced for shipped package features.**

## Active-access invariant

A package entitlement is available only when all of these match:

- subscription status is `ACTIVE`;
- `endDate` has not passed;
- the package audience matches the actor (`BUYER` or `SELLER`);
- the package track matches the feature (`LOCAL_B2B` or `INTERNATIONAL_B2B`);
- the package-specific entitlement flag and quota permit the operation.

### Package Manager (new pkgcontroller) packages

Sellers now buy packages from the admin Package Manager, stored in
`NewPkgSubscription`. `getCompanyAccessLevel` (`lib/company-access.ts`) checks
them after a same-track legacy `UserSubscription` and before the legacy
any-track fallback, so the post-product page, product create/restore/edit APIs,
listing quotas and lead routes all honor them. A subscription counts when it is
effectively `ACTIVE` (approved, started, not ended) and covers a marketplace of
the track (`lib/new-pkgcontroller/legacy-access.ts`):

| Legacy track | Package Manager marketplaces | Listings table |
| --- | --- | --- |
| `INTERNATIONAL_B2B` | `INTERNATIONAL_B2B`, `AFRICA_B2B`, `GLOBAL_MARKET` | `B2bProduct` |
| `LOCAL_B2B` | `LOCAL_B2B`, `LOCAL_SHOP` | `LocalProduct` (B2B wholesale) |

Posting requires the `POST_PRODUCTS` service and `maxListings > 0`; the listing
cap is the sum of `maxListings` across covering subscriptions (paid packages
stack; each one's share ends with its term).

**Post limits are per marketplace (2026-10-14).** The track grouping above still
decides feature flags and auto-approval. The post limit and the post count,
though, are per Package Manager marketplace, the same rule as
`getNewPkgAccess(companyId, marketplace).maxListings`:

- A marketplace's limit is the sum of `maxListings` of the live packages that
  cover it and include `POST_PRODUCTS`. Packages for other marketplaces never add
  to it. For example, a monthly Local B2B plan with 2 posts gives exactly 2
  Local B2B posts, and three 1-post Africa plans give 3 Africa posts regardless
  of a 300-post International plan.
- A bundle covering several marketplaces (e.g. All Access) gives its
  `maxListings` on each marketplace it covers.
- **Usage is spent, not borrowed.** Usage counts the posts made on that
  marketplace during the current package term, recorded in the append-only
  `seller_post_usage` ledger. Deleting, archiving or letting a post expire never
  gives its slot back; to post more, the seller upgrades or buys another
  package. For example, a 2-post plan allows 2 posts in its term, even if both
  are deleted. The term starts at the earliest start date of the marketplace's
  live packages, so a package bought after the old ones ended starts with a full
  allowance.
- **Restoring** an archived post is free when its slot was used in the current
  term. Otherwise it uses a slot (a `RESTORE` row). Restoring always needs a
  live package for the marketplace.
- `B2bProduct.marketplaces` records the marketplace of International, Africa and
  Global posts; posts with an empty array (made before 2026-10-14) count as
  International B2B.
- A legacy `UserSubscription` package applies only to its own track's
  marketplace, and only when no Package Manager package covers that marketplace.
- **Free trial (2026-11-10).** For 1 year after a company is created, each of
  International B2B and Africa Regional allows 1 post without a package, when no
  package covers it and the company never had an approved package for it
  (`lib/seller-trial.ts`). It is the only posting allowed without a package. See
  `docs/prd/feature-seller-free-trial.md`.

Create and restore in `/api/company/b2b-products`, `/api/company/local-products`
and `/api/marketplace/local/post` (plus republishing in `/api/marketplace/local/my-ads`)
check the limit and write the post under a per-company, per-marketplace advisory
lock (`withPostingLock`). Refusals return `403` with `code: "PACKAGE_REQUIRED"`
or `"LISTING_LIMIT_REACHED"`. Code: `lib/marketplace-allowance.ts` (pure rule)
and `lib/marketplace-posting-access.ts` (loading and enforcement). Other flags map
from service codes (`RECEIVE_INQUIRIES` → leads/inquiries/messaging,
`RFQ_ACCESS` → demand responses, `FEATURED_PRODUCTS`, `VERIFIED_BADGE`).
Package Manager plans have no request quota.

Seller posts publish straight to the package's marketplace. When the company
has a live package for the track that allows posting and marketplace
visibility, create, restore and edit set the listing to `APPROVED` instead of
`PENDING` (`sellerPostStatus` in `lib/listing-options.ts`). Without one, the
post waits in `PENDING` for admin review as before. Admins can still reject or
archive published posts. Rejected and archived listings keep their status when
edited. Publishing invalidates the `homepage-products` cache tag so the cached
International B2B and homepage feeds show the post.

`PENDING`, `CANCELLED`, `EXPIRED`, wrong-track, and wrong-audience records grant
no package features. The API enforces this even if a stale browser still shows
an old button.

Cancellation/expiry now closes these shipped paths immediately:

- buyer RFQs and demand posting on the matching track;
- buyer-to-supplier messaging;
- supplier contact unlocks and previously granted contact visibility;
- seller listing creation, restoration, editing, and public marketplace visibility;
- seller lead inbox access, lead mutations, demand responses, and thread replies.

Archiving or deleting the account's own listing remains available after expiry
because it reduces/removes public data rather than granting a paid capability.
Payment, subscription, supplier-grant, and listing records remain stored for
audit and later reactivation.

Implemented presentation boundary:

- Analytics, team capacity, featured placement, and the legacy seller request
  counter are hidden from customer-facing capability summaries until their
  workflows are implemented and enforced.
- Verification is labeled as eligibility to apply, not approval.
- Priority support is labeled as an operational service promise.
- `leadAccess` is presented as public-demand response access, which matches its
  current server enforcement.

## Historical audit notes (superseded)

The material below records the gaps that originally motivated entitlement
enforcement. Where it conflicts with the active-access invariant and current
feature switches above, the current rules above are authoritative.

## The original problem

Five seller entitlements are configurable by admins in
`/dashboard/service-packages`, are returned by the two company product routes,
and render as a green "included" checklist in
`features/company-dashboard/components/listings-panel.tsx` — but **nothing reads
them to allow or deny anything.**

A seller on the free tier currently receives the same leads, the same
(non-existent) analytics, and the same team capacity as one who paid 210,000 ETB.
The dashboard tells them otherwise. That is a refund conversation, not a missing
feature.

## Current enforcement status

| Entitlement | Feature exists? | Enforced? | Recommendation |
|---|---|---|---|
| `maxListings` | yes | ✅ server-side | keep as-is — this is the reference implementation |
| `marketplaceVisibility` | yes | ✅ server-side | keep as-is |
| `featuredListings` | partial | ⚠️ only sets `packageTier: "GOLD"` | finish or relabel |
| `leadAccess` | yes (leads inbox) | ❌ none | **enforce** |
| `analyticsAccess` | **no** | ❌ none | **remove from UI** until built |
| `prioritySupport` | operational only | ❌ n/a | **relabel** as a service promise |
| `verifiedBadgeEligible` | no (badge is verification-driven) | ❌ none | **relabel** as eligibility |
| `maxTeamMembers` | **no invite endpoint exists at all** | ❌ none | **remove from UI** until team management ships |

## Per-entitlement decisions

### 1. `leadAccess` — enforce (highest value)

The leads inbox is real (`app/api/company/leads/route.ts`,
`features/company-dashboard/components/leads-inbox-panel.tsx`) and completely
ungated.

- Gate the seller branch of `GET /api/company/leads` on
  `getCompanyAccessLevel(companyId, track).hasLeadAccess`.
- **Migrate before enforcing.** Every currently-seeded seller package was set to
  `leadAccess = true` by `20260729120000_add_service_package_entitlements`, but
  free-tier companies have no subscription and would lose inbox access the moment
  this ships. Decide explicitly whether the free tier keeps a capped number of
  leads (recommended: yes, mirror `FREE_TIER_LISTING_CAP` with something like
  `FREE_TIER_LEAD_CAP`) or loses the inbox entirely.
- Return the structured-quota shape, not a flat 403 — same pattern as the
  listings cap, so the wall becomes an upsell.

### 2. `analyticsAccess` — remove from the UI

There is no analytics feature anywhere in the codebase; the only references are
package plumbing. Showing "Analytics ✓" as a delivered benefit is the clearest
case of the dashboard overstating what was sold.

- Remove the row from the `listings-panel` checklist.
- Keep the column and the admin field (harmless, and it pre-wires the feature).
- Re-add to the checklist in the same PR that ships actual analytics.

### 3. `maxTeamMembers` — remove from the UI

`CompanyMember` exists, but there is **no invite or add-member endpoint in the
codebase**. The number is configurable, displayed, and completely inert.

- Remove "N team members" from the checklist.
- When team management ships, enforce in the invite endpoint by counting
  `CompanyMember` rows with `status: ACTIVE` against `access.maxTeamMembers`.

### 4. `prioritySupport` — relabel, do not enforce

This is a genuine promise the sales desk fulfils out-of-band (the +251 904 944 444
line). It is legitimately not code-enforceable.

- Move it out of the entitlement checklist into the package description copy,
  where an unverifiable service promise belongs.

### 5. `verifiedBadgeEligible` — relabel

The trust badge is driven by `Company.status` / `CompanyVerification`, not by the
package. The field means "may apply for the badge", which the checklist's ✓/✗
presentation misreads as "has the badge".

- Rename the UI label to "Eligible to apply for verified badge", or
- Gate the *verification submission* endpoint on it, if applying is meant to be
  a paid privilege. Pick one; today it means nothing either way.

### 6. `featuredListings` — finish or relabel

Sets `packageTier: "GOLD"` on created b2b listings
(`app/api/company/b2b-products/route.ts:165`) but nothing sorts, filters, or
styles by `packageTier`.

- Either make marketplace ordering respect it (the actual sold benefit —
  "featured placement"), or drop it from the checklist until it does.

## Related, already fixed

- `requestsRemaining` was written at activation in three places, displayed on the
  international-b2b dashboard, and decremented nowhere. Buyer supplier quota now
  runs through `lib/supplier-access.ts`, which counts real
  `SupplierAccessGrant` rows instead. The seller-side `requestsRemaining` display
  is still unbacked and should either be wired to a real counter or removed.

## Suggested sequencing

1. Remove `analyticsAccess` + `maxTeamMembers` from the checklist (pure honesty
   fix, no behaviour change, ship immediately).
2. Relabel `prioritySupport` and `verifiedBadgeEligible`.
3. Decide the free-tier lead policy, then enforce `leadAccess`.
4. Finish `featuredListings` ordering, or drop it.
