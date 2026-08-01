# Step C — Decorative entitlements: enforce or remove

Status: **active subscription boundaries enforced for shipped package features.**

## Active-access invariant

A package entitlement is available only when all of these match:

- subscription status is `ACTIVE`;
- `endDate` has not passed;
- the package audience matches the actor (`BUYER` or `SELLER`);
- the package track matches the feature (`LOCAL_B2B` or `INTERNATIONAL_B2B`);
- the package-specific entitlement flag and quota permit the operation.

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
