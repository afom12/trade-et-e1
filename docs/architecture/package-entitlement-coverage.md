# Package entitlement coverage

## Temporarily unavailable marketplace features

- The B2B marketplace displays an `AI Match` preview card, but its action is disabled until a real server-backed supplier matching workflow replaces the current demonstration implementation.

## Seller controls

| Package setting | Enforced surface |
| --- | --- |
| Post products | Local and International posting APIs, listing CTA, and direct posting routes |
| Show products | Public product feeds and owner-dashboard hidden status |
| Show company profile | Seller-managed profile presentation outside the verified directory membership rule |
| View company profiles | Company-profile API and B2B supplier identity cards |
| Access supplier contacts | Supplier directory and company-profile private contact fields for active seller-company members |
| Receive inquiries | Product/company inquiry creation |
| Lead inbox | Seller lead-list API and protected inbox UI |
| Message buyers | Seller conversation reads and replies |
| Respond to demands | Demand contact-response API |
| Featured products | International product promotion tier and featured ordering |
| Priority support | Entitlement is resolved and displayed; operational support-queue routing is not implemented |

## Buyer controls

| Package setting | Enforced surface |
| --- | --- |
| Post buying requests | Buying-request and product-inquiry creation APIs |
| Buying request limit | Rolling 30-day buying-request allowance |
| Save products | Saved-product list and write API |
| Saved product limit | Saved-product write API |
| View supplier profiles | Supplier directory identities and company-profile API |
| Unlock supplier contacts | Supplier access grants and protected contact details |
| Supplier contact limit | Supplier access grant allowance |
| Unlock contacts yourself | Supplier directory unlock action |
| Message suppliers | Product inquiries and buyer conversation replies |
| Analytics / priority support | Entitlements are resolved; dedicated analytics and support-queue products are not implemented |

`AI Supplier Matching` is displayed as unavailable in package management and
cannot be selected until a real server-backed matcher exists.

`Buyer Analytics` and `Priority Sourcing Support` are also displayed as
unavailable and cannot be sold until their dedicated workflows exist.

## Audit result

The B2B landing page previously used a static supplier list with an
unconditional purchase popup. It now consumes `/api/suppliers`, which resolves
buyer contact grants and seller `sellerCanViewProfiles` access independently.
No supplier identity is sent for a locked card.

The public supplier directory is one unified catalog of `VERIFIED` companies
for the selected marketplace. Admin-created companies and companies created
through supplier onboarding use the same query and are never duplicated.
Directory membership does not require a company member, approved product, or
active seller subscription. Verification controls membership; viewer package
entitlements continue to control identity/profile visibility, messaging, and
private contact access.

Locked supplier actions pass the missing entitlement into the buyer package
catalog. Recommendation is computed from live package capabilities and price,
not package names or hard-coded IDs. For an existing subscription, the shared
upgrade policy requires a capability-and-allowance superset with at least one
improvement. The catalog uses this policy for presentation and the Stripe
checkout API repeats it as the authoritative server boundary. The existing
payment activation transaction expires the old track subscription only after
the replacement payment succeeds.

Feature-driven package links are also an explicit audience-selection boundary.
The feature parameter is forwarded to the catalog API, which permits the buyer
catalog to override a seller-only workspace for that request. Without this
exception, supplier accounts browsing the sourcing directory would receive
seller packages and no valid buyer-feature recommendation.

Seller contact access is deliberately separate from buyer grants. The seller
company subscription is checked server-side for the directory marketplace
track, and access ends with that subscription. It does not spend buyer quotas
or write per-user supplier grants.

Known incomplete product capabilities:

- Local B2B does not currently have a promoted-listing field equivalent to the
  International product `packageTier` behavior.
- Priority-support flags do not yet route tickets into a dedicated queue.
- Analytics flags do not yet unlock a dedicated analytics dashboard.
- `maxTeamMembers` remains a stored legacy limit without a member-invitation
  enforcement flow.
