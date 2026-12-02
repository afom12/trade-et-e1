# Africa Trade module

Africa Trade ("Africa Trade — Powered by TradeEthiopia") is the pan-African B2B
marketplace at `/marketplace/africa`. This document describes its module
boundary, data model, policies and the 2026-11-20 schema change.

## Module boundary

```
features/africa-trade/
  types.ts                 Domain contracts (AfricaListingCard/Detail, supplier summary, catalogue query)
  data/                    Pure mapping: categories, countries, row → contract mappers
  lib/                     Pure helpers: money (minor units), catalogue query parsing, quote comparison, JSON-LD
  policy/                  Business rules: listing visibility, contact policy, inquiry + admin schemas
  server/                  Prisma access: listings read model, suppliers, RFQs, contact, buyer inquiries, cache tags
  components/              Africa Trade UI (server components + small client islands)
app/(main)/marketplace/africa/   Thin route files (overview, products, product/[id], suppliers, my-quotes, compare, sitemap)
app/api/africa-trade/            Inquiries, viewer-specific contact, listings page (load more), search suggestions
```

Rules:

- Pages and components never import Prisma; only `server/` does.
- Other modules invalidate Africa caches through `revalidateAfricaTrade()` (never by tag name).
- Shared platform services are reused, not copied: leads/messages (`lib/leads/submit-lead.ts`),
  company verification, supplier access grants (`lib/supplier-access.ts`), quotations
  (`features/leads/lib/quotation-card.ts`), notifications and email.

## Listing read model

Two sources sit behind one `AfricaListing` contract:

| Source | Table | Owner | Visible when |
| --- | --- | --- | --- |
| `catalog` | `AfricaProduct` | Admin; optionally linked to a supplier via `companyId` | `status = APPROVED`, linked supplier not suspended (sample rows shown, labelled — see below) |
| `seller` | `B2bProduct` (marketplaces includes `AFRICA_B2B` or legacy empty) | Supplier company | Approved, company holds an active `AFRICA_B2B` package, not suspended |

Visibility lives in `policy/listing-visibility.ts` and is used by every page, the sitemap,
the inquiry API, the homepage Africa strip and `/api/marketplace/africa/sync`.

Filtering, counting and ordering happen in the database. The two sources are merged with the
same comparator the database used (`compareListings`), so pagination is exact. Price sorts read
at most the browsable window. Filter-only browsing is cached for 60 s under `africa-trade-listings`.

## Product discovery

### Smart search (typo tolerant)

Free-text searches (`?q=`) run over a small in-memory **search index** of public listings
(`server/search-index.ts`). It holds light fields only (title, category, supplier name, a few
detail words, country, availability, price, thumbnail) and is built from the same visibility
`where` clauses. It is cached for 60 s under the `africa-trade-listings` tag, so supplier and
admin edits invalidate it.

Matching (`lib/fuzzy.ts`, pure and unit-tested) normalises accents and punctuation, splits a
number from its unit ("100HP" = "100 hp", "50kg" = "50 kg"), stems plurals (with an exceptions
list: news, series, glasses…; "shoes" = "shoe"), expands a small synonym list (corn/maize,
cacao/cocoa, …), and accepts:

- starts-with matches from 3 letters ("co" no longer matches cocoa, coffee, cotton);
- typos (Damerau–Levenshtein) only from 5 letters, 1 typo for 5–7 letters and 2 from 8, and only
  when the first letter matches, so "rice" ≠ "price", "salt" ≠ "malt", "corn" ≠ "cord";
- no typos at all in descriptions (exact, starts-with or synonym only).

**Amharic and local names.** Normalisation keeps Ge'ez script letters (U+1200–137F except the
Ethiopic punctuation U+1360–1368, which separates words; U+1380–139F; U+2D80–2DDF;
U+AB00–AB2F), so Amharic queries and Amharic-titled listings are searchable. Synonyms live in
one data file, `data/search-synonyms.ts`:

- `ENGLISH_SYNONYM_GROUPS`: trade names for the same thing, all interchangeable (corn ↔ maize).
- `LOCAL_TERMS`: Amharic spellings and transliterations (ቡና / buna / bunna) match each other and
  the entry's English names, in both directions. The English names of one entry are not made
  synonyms of each other (berbere → chili, pepper, spice does not make "pepper" match "spice").
  English names may be phrases: "jebena" finds "coffee pot" listings and "coffee pot" finds
  "jebena" / "ጀበና" listings.

A query with nothing searchable left ("!!!", "the", "።") is treated as browsing. Ranking order:
exact name > name contains every word > typo matches > category > supplier > description.
Every query word must match. If no listing matches every word, the closest title matches are
shown with a "closest matches" notice. Real listings always rank above sample rows, and sample
rows never match on their stored seller name.

Scaling note: the index is fine for thousands of listings. Beyond that, move to Postgres
`pg_trgm` / `tsvector`, which needs a database extension (not approved yet).

### Autocomplete

`GET /api/africa-trade/search/suggest` returns products, search phrases (taken from real titles),
categories and suppliers. The client (`components/search-autocomplete.tsx`) debounces 180 ms,
cancels stale requests (AbortController plus a sequence number), supports ↑/↓/Enter/Esc, and
scopes suggestions to the active category/country filter.

### Load more

The catalogue shows 12 products, then a "Load N more products" button
(`components/load-more-listings.tsx`). `?page=N` in the URL means "N groups loaded", so a reload
or a shared link restores the same list. That list is server-rendered up to 8 groups (96
products). Each click fetches one page from `GET /api/africa-trade/listings` with the same
filters, and items are de-duplicated by `source:id`. The button is a real link, so it also works
without JavaScript.

### Product page

The product page has a gallery with thumbnails, previous/next, swipe, keyboard control and a
full-screen viewer, plus a sticky mobile action bar (price + Request a quote). The "Similar
products" carousel scores on shared name words, then same category, supplier and country. It
never shows the product itself or unrelated listings. A "More from this supplier" carousel uses
the same index.

### Sample images and WhatsApp

Listings without a photo show a representative **sample image** chosen from the product name, then
the category (`lib/sample-image.ts`), labelled "Sample image" wherever it is readable. It is
display-only: nothing is written to the database, a real image always wins, and it never appears in
JSON-LD, Open Graph or the sitemap. Photos that print a country of origin or show a brand are
excluded. To replace one, upload the real image on the listing; the sample disappears automatically.

Cards have **Details** (the product page, with the structured quote request) and **WhatsApp**. The
WhatsApp button opens a chat with the TradeEthiopia trade desk (+251 904 944 444, the platform's
public desk number), pre-filled with the product name and its absolute link (`lib/whatsapp.ts`).
Supplier phone numbers stay behind the contact policy. The product page offers both actions,
including in the mobile sticky bar.

### Compare and recently viewed

Up to 4 products can be compared at `/marketplace/africa/compare?items=catalog:id,seller:id`.
Rows are read fresh from the database. Missing values show "Not stated", and "lowest price" is
marked only when the prices share a currency. The comparison selection and the "Recently viewed"
strip are stored in the browser (`localStorage`, public listing facts only; nothing is sent to
the server).

### Honest data rules

- No ratings, review counts, discounts or "verified" claims unless backed by data.
  "Verified supplier" means `Company.status = VERIFIED` from the platform verification flow.
- Prices are shown as written unless the currency is known (explicit `currency` column, or an
  ISO code written in the price text). `B2bProduct.currency` is a column default the post wizard
  never sets, so it is ignored. Amounts are converted to integer minor units by string parsing.
- Certifications are labelled "Supplier-declared, not checked" unless an admin marks them VERIFIED.
- Missing fields are hidden, never defaulted.

## Original sample listings

The previous catalogue loader inserted ten sample rows (`legacyId` `africa-seed-1…10`) on the
first visit to an empty table. That write path is removed; the rows are untouched.

Product-owner decision (2026-11-20): they stay **visible, labelled "Sample listing"**:

- their stored seller names (real-sounding companies that never supplied them) are never shown or searchable;
- the detail page explains they are illustrative and routes inquiries to the trade desk;
- they are `noindex`, have no JSON-LD, and are left out of the sitemap and the homepage "latest" strip;
- `/api/marketplace/africa/sync` returns them with `isSample: true` and an empty `seller`;
- linking a real supplier company to one turns it into a normal listing;
- admins see them flagged `isDemo: true`.

## Contact model (hybrid)

`policy/contact-policy.ts`:

- Listing owned by a supplier company → inquiries go to that company's leads inbox (`SUPPLIER_INBOX`).
- Listing with no supplier company → TradeEthiopia trade desk (`TRADE_DESK`), labelled as such in the UI.
- Direct phone/email/WhatsApp are released only to a viewer with a `SupplierAccessGrant` for the
  company or an active member of it, and only for VERIFIED suppliers. No placeholder numbers.

Africa leads are routed by `targetCompanyId` fixed at creation. They are deliberately not matched
by later listing ownership, so linking a catalogue row to a supplier never moves earlier trade-desk
inquiries (and the buyer's contact details) into that supplier's inbox.

## Schema change — `20261120120000_add_africa_trade_listing_layer`

Additive only. Data impact: none on existing rows.

| Table | Change |
| --- | --- |
| `africa_products` | `companyId` (FK → Company, ON DELETE SET NULL, indexed), `currency`, `priceUnit`, `priceTiers` (JSONB), `images` (JSONB, default `[]`), `availability` (new enum `AfricaAvailability`), `leadTimeDays`, `supplyCapacity`, `packaging`, `hsCode`, `incoterms` (text[], default `{}`), `loadingPort`, `samplesAvailable`, `certifications` (JSONB) |
| `leads` | `africaProductId` (FK → africa_products, ON DELETE SET NULL, indexed), `marketplace`, `quantityUnit`, `incoterm`, `destinationCountry` |

Rollback is not scripted because it is destructive; it would drop the two FKs, two indexes,
the added columns and the enum, only after confirming no data is stored in them.

## Admin listings

`/api/admin/africa-products` validates with `policy/admin-listing.ts`: one of the 54 countries
(no Nigeria default), a linked non-suspended company or a "listed by" label, https/site-path
images only, Incoterms 2020 codes, HS-code format. New rows default to `PENDING`. DELETE archives
(`status = ARCHIVED`); rows, saved products and lead history are kept.

## Trust and reliability (P0, 2026-11-23)

| Rule | Where |
| --- | --- |
| A trade-desk inquiry (no supplier company) alerts every admin in-app, once per lead, linking to `/dashboard/leads?routing=desk`; the sidebar shows the count of new desk inquiries. The existing desk email is unchanged. | `lib/leads/submit-lead.ts`, `api/admin/pending-counts` |
| Quotation cards: only `SELLER`/`ADMIN` may post a quotation, only the `BUYER` may counter or accept, and an acceptance must name a quotation from the other side of the same thread. Enforced on the server; the thread renders a card only for an allowed author (older forged cards show as plain text). | `features/leads/lib/quotation-policy.ts`, replies API, `lead-thread.tsx` |
| Company reviews need an account, show the account name, are one per account per company (serializable transaction), reject invalid ratings, refuse members of the company, and are rate limited. | `api/company/[id]/reviews` |
| Rate limits: replies 60 per 10 min, RFQ posts 10 per hour, reviews 10 per day, reports 20 per day (per account). | respective routes |
| "Report this listing": signed-in buyers report a public listing (one report per account per listing); admins are alerted and decide in `/dashboard/reports` (compare-and-set, so two admins cannot both decide). | `policy/listing-report.ts`, `server/listing-reports.ts` |

Schema change `20261123090000_africa_trade_p0_trust` (additive and default-only): table
`listing_reports` (+ CHECK exactly one listing), `NotificationType.LISTING_REPORT`,
`africa_products.status` default `PENDING`, `company_reviews` without the 5-star / verified
defaults and a 1–5 CHECK added `NOT VALID` (new and updated rows only). Applied to the local test
database only.

## Not in scope (needs separate approval)

- Product orders, escrow and trade payments: payments remain package-only.
- Database full-text search (`pg_trgm` / `tsvector`) — needs a database extension; the in-memory
  search index is used instead.
- Server-side comparison lists / viewing history (kept in the browser only).
- Currency conversion (amounts are never converted between currencies).
- Translations (strings are centralised enough to extract; no i18n framework added).
