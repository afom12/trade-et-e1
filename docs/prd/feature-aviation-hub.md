# Aviation & Aircraft Sector Hub

## Summary
A sector business hub that connects aircraft owners, lessors, airlines, buyers
and aviation-service providers. TradeEthiopia acts as an introducer: visitors
submit requirements, listings or questions, an administrator reviews every
submission, and deals complete offline. There is **no payment, cart or
checkout** anywhere in the aviation section.

## Entry points
- **Homepage → "Explore Business Hubs" rail**: an "Aviation & Aircraft" card
  after the nine country hubs. Plane icon + `AV · Sector hub` label, `NEW`
  badge, text "Sales, leasing, ACMI, charter, parts, training…". The whole card
  links to `/aviation` (card data: `sectorHubs` in
  `features/home/components/business-hubs-section.tsx`).
- **Country hub pages** (`/business-hubs/<slug>`): a "Sector hubs" link to
  `/aviation/listings?country=<slug>`.

## Pages
| Route | Behaviour |
| --- | --- |
| `/aviation` | Banner ("Business Hub · Sector"), description, three actions (stacked on mobile, row on desktop), 8 category tiles (2 cols mobile / 4 desktop), "How it works" steps, verification notice. |
| `/aviation/listings` | Shows **only `APPROVED`** listings. Search box, category chips (All, Sale, Lease, ACMI, Charter, Cargo, Parts, Training, Partnerships), country and deal-type filters. Cards show image, category, title, country, deal type, "Price: On request" (or price), "Verified by admin" badge and an Enquire button. Owner contact is never shown: "Owner contact shared after admin introduction." A "No match? Submit your requirement" box links to the form. |
| `/aviation/enquiry` | One shared form. `?type=requirement \| listing \| enquiry` pre-selects the request type; `?listing=<id>` links an approved listing. |

Category slugs: `sale`, `lease`, `acmi`, `charter`, `cargo`, `parts`,
`training`, `partnerships`.

### Search and filters
- **Search** matches the listing title, summary, country, deal type and
  category name, so "parts", "wet lease" and "partnership" find their
  categories. It also understands country aliases ("UAE", "USA", "Turkey",
  "Dubai").
- **Country and deal-type dropdowns** apply as soon as a value is picked (the
  Search button remains for browsers without JavaScript). Category chips keep
  the other filters. A result count and a "Clear filters" link sit above the
  results.
- **Country dropdown** always lists all six regions (Africa, Europe, Middle
  East, Asia, Americas, Oceania) and every country (about 200, grouped by
  region), whether or not they have listings yet.

### Country filter
`?country=` accepts a region (`Middle East` or `middle-east`), a business-hub
slug (`dubai-uae` → United Arab Emirates, `united-states` → United States,
`europe`/`africa` → that region), a country name, or a common alias (`UAE`,
`USA`, `UK`, `Turkey`). Matching ignores case and accents. The canonical list
is `AVIATION_COUNTRIES`, and the regions are `AVIATION_REGIONS`, both in
`features/aviation/aviation-config.ts`.

## Enquiry form
Required: request type, name and company, country, email (validated),
telephone, aircraft or service, deal type (Sale / Lease / ACMI / Charter).
Optional: budget range (Under $1M · $1M–$5M · $5M–$20M · $20M+ · Prefer not to
say), required date, message, up to 5 documents (PDF/JPG/PNG, max 10 MB each).

On submit the submission is stored with status `PENDING`, the admin is
emailed, the submitter gets a confirmation email, and the page shows:
"Thank you. Your submission is pending review. A TradeEthiopia administrator
will check it and contact you. Nothing is published until approved."

Spam protection: hidden honeypot field, IP rate limit (5 per 10 minutes),
server-side zod validation and file-signature checks.

## Admin moderation (`/dashboard/aviation`)
- **Submissions** tab: filter by status, view contact details, documents and
  message, add internal notes, and Approve / Reject / Close / Reopen.
- **"Approve & publish listing"** on a *List offer* submission opens a
  pre-filled listing form. Publishing creates an `APPROVED` listing and marks
  the submission approved in one transaction.
- **Listings** tab: create, edit, publish, archive (unpublish) or reject
  listings. The owner's contact is shown to admins only.
- Listings are archived, never deleted, so enquiry history keeps its link.

## Mobile requirements
Stacked full-width action buttons, 2-column category tiles, tap targets of
44px or more, and 16px form inputs on mobile to avoid iOS zoom.

## Notice text (exact)
"TradeEthiopia provides aviation introductions and marketplace services. All
companies, aircraft, documents and transaction terms remain subject to
independent verification."
