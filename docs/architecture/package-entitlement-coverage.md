# Package entitlement coverage

## Temporarily unavailable marketplace features

- The B2B marketplace displays an `AI Match` preview card, but its action is disabled until a real server-backed supplier matching workflow replaces the current demonstration implementation.

## Seller controls

| Package setting | Enforced surface |
| --- | --- |
| Post products | Local and International posting APIs, listing CTA, and direct posting routes |
| Show products | Public product feeds and owner-dashboard hidden status |
| Show company profile | Public supplier-directory eligibility |
| View company profiles | Company-profile API and B2B supplier identity cards |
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

Known incomplete product capabilities:

- Local B2B does not currently have a promoted-listing field equivalent to the
  International product `packageTier` behavior.
- Priority-support flags do not yet route tickets into a dedicated queue.
- Analytics flags do not yet unlock a dedicated analytics dashboard.
- `maxTeamMembers` remains a stored legacy limit without a member-invitation
  enforcement flow.
