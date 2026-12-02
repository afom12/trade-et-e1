# New pkgcontroller

Backend scope: sellers select one or more marketplaces, retrieve matching pricing offers from the supplied pricing image, request packages for their company, and receive service entitlements after admin approval. Admins create/edit/archive offers, review subscriptions, revoke access, and inspect dated sales/revenue records.

The five fixed marketplaces are Local Shop, Local B2B, Africa B2B, Global Market and International B2B. Admins cannot create, rename, archive, or delete marketplace definitions. They create and manage packages inside these five canonical marketplace cards. Free is a lifetime offer and All Access covers all five marketplaces, but neither is presented as a marketplace section.

Owners/admins request packages; all active company members can inspect subscriptions and service access. All requests, including Free, require admin approval. Offline payment confirmation is part of paid approval. Rejection, cancellation, replacement and expiry have explicit effects on access, and subscription snapshots preserve the commercial terms at request time.

Removal means catalog archiving. Historical sales remain available with exact payment and approval times. Revenue is confirmed gross payments, separated by currency, with free activations excluded and no implicit refunds.

The admin dashboard includes a **Package Manager** sidebar entry at `/dashboard/package-manager`, protected by the dashboard's server-side admin guard. Its three sections cover catalog editing, subscription review, and sales reporting. The catalog editor uses marketplace and service checkboxes, validates terms and prices, and preserves sold terms. Archiving requires confirmation; archived plans can be restored. Approvals require the payment reference, received-at UTC timestamp, and explicit payment confirmation for paid packages. Rejecting or cancelling requires a reason. Reports support inclusive UTC date selection, package filtering (including archived plans), separate ETB/USD metrics, daily revenue bars, package/marketplace breakdowns, and a paginated payment ledger.

The page exposes loading, empty, error, and success states, pagination, and refresh. It uses the new controller exclusively; the legacy Packages and Subscriptions menu entries remain available for the legacy backend. No new customer-facing package page is included, and existing customers/resource handlers are not migrated. Shared listing allowances must be enforced by those handlers when they adopt the new entitlements. The [API contract](../api/new-pkgcontroller.md) defines request bodies, responses, policy choices and setup.

The Package Manager catalog displays six fixed package cards: Local B2B, Local Shop (B2C), Africa B2B, International B2B, Global Market, and All Access. Monthly, six-month, and annual offers appear inside the corresponding standard-package card. Global Market starts without canonical billing offers and accepts packages created for that marketplace. The Free definition remains available to package APIs and historical subscriptions but is not presented as a marketplace card. The screen has no arbitrary marketplace creation or catalog pagination. Package identity and billing term are read-only for standard offers. Missing standard offers display published defaults as unconfigured, with a setup action that preserves existing prices. Archived offers remain within their card and can be restored.

As of 2026-11-17, All Access is explicitly included in the admin grouping again. Its 1-, 6-, and 12-month offers are visible and manageable in Package Manager; this restores the bundle card that was hidden by the five-marketplace grouping refactor without changing stored plans or subscriptions.


Included services now match the wording, order, and package-specific bullets in the supplied pricing image. The editor shows only those checked, read-only inclusions, with the published listing allowance. Bundle bullets remain concise; their explicitly inherited entitlements are expanded internally.


Updated admin behavior: Create package adds custom offers alongside the six grouped standard plans. Additional packages are paginated and allow edit, Delete, and Restore. Custom names, prices, billing terms, listing limits, and marketplaces are configurable. Services are selected from the image-based pricing-plan presets; editing can keep existing services. Standard plans retain their fixed published services. Delete archives an offer, removing it from sale while retaining subscription/payment history. This supersedes the earlier restriction against creating additional packages.


The package editor starts with required selection from the five static marketplaces. Saving without a marketplace shows an inline error and focuses the first marketplace checkbox. Selected marketplaces are persisted and determine where an active package is available. Global Market uses the same custom name, price, term, listing allowance, service, activation, and archival controls as the other marketplace package cards. Archived custom packages remain discoverable through **Show archived**, so a hidden archived slug cannot block creation without giving the administrator a restore path.

The editor opens as a dialog with a fixed header (title, marketplace section, close), a scrollable body, and a fixed footer holding **Cancel editing** and **Save package**. The body is grouped into Marketplaces, Package details, Pricing & billing, and Limits & availability. Marketplaces are selectable tiles with a live "n of 5 selected" count, availability is a switch, and on wide screens a summary panel previews the name, price, term, listing allowance, status, and marketplaces as the administrator types. Validation and server save errors appear in the footer next to the save action. Field labels and saved data are unchanged.

Admin marketplace cards show the section name, a package count, and **Create package** in the header. Standard billing options and custom packages share one row layout: the term or package name with the price, a muted line with listings, subscribers (and marketplace coverage for custom packages), a collapsible "n services included" list, and low-emphasis Edit / Archive (or Restore) actions. Custom packages carry a "Custom" tag; only archived rows show a status badge.

The seller package journey requests active packages for all five canonical marketplaces, including `GLOBAL_MARKET`. An active Global Market package created by an administrator is therefore selectable in the seller **Choose a Plan** step without maintaining a second hard-coded Global price catalog.

Each seller package card presents its name, description, total term price, billing term, product allowance, marketplace coverage, and the complete included-service list. Technical service identifiers are converted to readable labels, and the whole card remains keyboard-selectable as a radio option.

Marketplace-section creation, editing, and deletion were retired. Historical marketplace-section rows remain stored for audit and compatibility but no longer control the Package Manager UI.


The separate Additional packages section is removed. Created packages now appear in the main Marketplace packages grid beside the six standard plans. Create, Edit, Delete, Restore, and custom-offer pagination remain available. No stored packages or subscriptions are deleted by this layout change.


Deleted packages are excluded from package catalog cards by default, ensuring deleted standard billing options and custom packages do not display in the frontend after deletion. A "Show archived" toggle allows administrators to reveal archived billing options when needed to perform a Restore, while preserving all underlying records and subscription histories.


Created packages appear inside their selected marketplace cards in Admin Package Manager, rather than as standalone cards in the main grid. Each package card, including All Access, features a Create button to configure new plans directly with pre-selected defaults. Local B2B, Local Shop, Africa B2B, and International B2B each show their assigned active custom offers. Selecting multiple marketplaces displays the same offer in each selected section. When all marketplaces are selected or an offer is created for All Access, it appears inside the All Access card. Editing marketplace assignments moves the offer on refresh.

## Seller packages page and payment channels (2026-10-08)

`/mydashboard/seller/packages` displays the Package Manager catalog, grouped as Free, one section per
marketplace, and All Access, replacing the legacy `ServicePackage` panel on that page. Sellers see
their active and pending package-manager subscriptions at the top.

- **Buying again and upgrading**: a held paid package shows "Buy again" instead of a locked
  "Current package". Buying it again, or buying a bigger package, adds its posts on top of the
  existing ones for its own term, so a seller who used every post can keep posting. Expired
  packages can always be bought again. A held Free plan stays locked, and one pending request per
  marketplace at a time still applies.

- **Local packages (ETB)**: paid through Chapa using Telebirr, CBE Birr, or a supported Ethiopian card.
  The seller UI does not expose bank-account details or create a manual-payment request. Chapa
  confirmation activates the package automatically.
- **International packages (USD)**: the seller chooses Chapa (converted to ETB, with the final charge
  shown by Chapa) or Stripe. Provider confirmation activates the package automatically.
- **Free**: request, then admin activation (unchanged).

Out of scope: the Become-seller journey's development test checkout still only unlocks onboarding and
charges ETB packages by card; the public `/packages` page still shows the legacy catalog; product
posting and lead features still read legacy entitlements (`lib/company-access.ts`).

### Become-seller journey (2026-10-08)

Package selection > company onboarding > payment. The Become-seller modal saves the chosen packages
(localStorage `trade_et_seller_package_cart`) and goes straight to onboarding; the development-only
pre-onboarding Stripe test checkout is no longer in this journey and onboarding pages no longer require
it. After the company is created (or if the user already has one) the user lands on
`/mydashboard/seller/packages`, which submits the saved cart once:

- free packages: one request, pending admin approval in Package Manager;
- paid packages: returned to the package page's secure payment picker; Chapa handles ETB plans and
  either Chapa or Stripe handles USD plans.

### Online-only paid package checkout (2026-10-21)

Paid seller catalog packages no longer display receiving bank accounts, proforma links, or receipt
instructions. Every paid package offers Chapa and Stripe. Chapa always charges ETB and Stripe always
charges USD, converting the catalog price server-side when necessary. The confirmation dialog shows
the catalog price and provider-currency guidance; the provider shows the final charge before the
customer confirms.
Historical manual requests remain visible as awaiting staff review, but new customer purchases do not
create them. Free packages continue to require approval and do not enter a payment provider.

The subscription preserves both values for audit: `catalogPrice` / `catalogCurrency` record the
selected offer, while `price` / `currency` and `paidAmount` record the provider charge. `exchangeRate`
stores the ETB-per-USD rate used when conversion occurs.

### Responsive payment picker (2026-11-03)

For Ethiopian companies, the seller Package Manager payment picker offers ArifPay and Chapa in ETB
plus Stripe in USD. On phones it opens as a full-width bottom sheet with a safe-area-aware footer,
touch-sized controls, wrapped provider labels, and an internally scrolling body constrained to the
dynamic viewport height. From the `sm` breakpoint it becomes a centered, width-constrained dialog.
The picker is rendered in a document-level portal so transformed dashboard containers cannot change
its viewport or clip right-aligned controls. The layout must not create horizontal overflow at 320px
or wider viewports, and opening it locks background-page scrolling.

### Renewing a previous package (2026-11-10)

When a marketplace has no live package, My Listings (`ListingsPanel`) shows a single status card in
place of the old quota card, "products hidden" banner and "every post used" warning. The card reads
the company's subscriptions (`GET /api/new-pkgcontroller/subscriptions`) and picks the package to act
on with `pickRenewablePackage` (`lib/seller-package-renewal.ts`):

- **Payment pending** (a PENDING package on the marketplace): **Complete payment** opens Packages,
  where the open payment is shown.
- **Expired** (the newest EXPIRED paid package): "{plan} has expired", how many saved products are
  hidden, and **Renew package**.
- **No active package** (nothing to renew, or only free/trial packages): **Choose a package**.

With an active package the card says "All N posts used" (**Get more posts**) or "Products hidden from
buyers" (**Upgrade package**) when those apply. Otherwise only a compact "X of N posts used" bar shows.

**Renew package** links to `/mydashboard/seller/packages?renew=<planId>` (plus `marketplace` and
`returnTo`). Sellers often don't remember which package they had, so the Packages page finds it for
them. Nothing is charged until they confirm:

1. **Right marketplace.** The page validates the id (`parseRenewPlanId`), removes `renew` from the
   URL, and opens that plan's marketplace with its packages listed.
2. **Previous package recognised.** From the company's own subscriptions, the page takes the
   `?renew=` plan, else the newest expired paid package in the requested marketplace (or any
   marketplace). Marketplaces with live access are skipped. This also works when the seller opens
   Packages without a renew link.
3. **"Welcome back" card** above the marketplaces: "Renew your previous package" with the plan,
   marketplace, length, posts and price, a **Renew & pay {price}** button, and "Or choose a different
   package or marketplace below." In the list, that plan comes first, is outlined, and carries a
   **Your previous package** badge. Its button reads **Renew package**.
4. **Payment confirmation.** **Renew & pay** (or the card's button) opens the payment sheet titled
   "Renew package" ("Same package, new term. Choose how to pay."). Choosing any other package or
   marketplace is the normal purchase or upgrade flow.

If the plan is no longer offered or is free, a toast explains it and only the list shows. A blocked
quote shows its message on the card and disables the button. Pricing, renewal timing and activation
are unchanged: the same `/quotes`, checkout and activation rules apply, and after payment the seller
returns to My Listings.

### Seller dashboard overview (2026-10-08)

The seller dashboard home (`/mydashboard/seller`) Package stat card and subscription card now read Package Manager subscriptions (`NewPkgSubscription`) instead of legacy `userSubscription`. International tab: INTERNATIONAL_B2B, AFRICA_B2B, GLOBAL_MARKET; Local tab: LOCAL_B2B, LOCAL_SHOP. A live ACTIVE package is shown first, otherwise the newest PENDING request. The query selects only pre-existing columns.
