# Package Purchase Policy: Upgrade-Only, Renewals, No Double Payment

## Goal

A seller never pays twice for the same package, by any payment method (Chapa,
card/Stripe, bank transfer), and can only move to a **higher** package. Every
rule is decided on the server; the dashboard shows the result before any payment.

## Business country (2026-10-26)

The company's registered country (`Company.countryCode`, set in the business
details form, then editable by the owner in Company Profile → Contact & Address
until verification is approved) decides what it may buy and how
it pays. The rule lives in `lib/seller-country-markets.ts` and is enforced on the
server for every payment path (`lib/new-pkgcontroller/country-policy.ts`).

| Business country | Marketplaces | Payment methods |
| --- | --- | --- |
| Ethiopia (`ET`, also the default) | All 5: Local Shop, Local B2B, Africa B2B, Global Market, International B2B | Chapa (ETB), card (Stripe, USD), bank transfer |
| Any other country | Africa B2B, Global Market, International B2B only | Card (Stripe, USD) only |

- The dashboard shows a non-Ethiopian business only the cross-border packages
  and only the card payment option. A package spanning a local marketplace is
  hidden for it.
- The server refuses with `403` a local-marketplace package, a Chapa checkout or
  a bank-transfer request from a non-Ethiopian business. Free package requests
  are not payments; only the marketplace rule applies to them.
- Onboarding: a business outside Ethiopia cannot register for Local Market or
  Local B2B, and Chapa is offered only when the business country is Ethiopia.
- Changing the country: leaving Ethiopia is refused while the company holds or
  awaits a local-marketplace package or has an open Chapa or bank-transfer
  payment, so nothing it paid for becomes unusable. After verification only
  support can change it. See `docs/api/admin-supplier-profile-api.md`.
- This replaces the 2026-10-23 rule that limited Ethiopian sellers to the two
  local marketplaces.

## Back to where the seller was (2026-10-27)

A seller usually opens Packages because a feature needed a package (Post a
product, Leads inbox, My listings). Those links now carry `returnTo` (the page)
and `marketplace` (`lib/seller-return-to.ts`):

- Packages opens that marketplace and shows **Back to …** above the title.
- `returnTo` survives the Chapa and Stripe checkout and the return leg.
- Chapa opens in the same tab and returns to a receipt page after its own
  receipt (Return URL set in the Chapa dashboard). The receipt shows the amount,
  references and packages, then **Continue to your packages** (or business
  details for "become a seller"). This covers Packages, the company dashboard and
  "become a seller".
- Once payment is confirmed, **Your package is active** offers **Continue to …**
  (for example *Continue to Post a product*, on the marketplace just bought).
  Without a `returnTo` it offers *Continue to Post a product*.
- Only in-app pages under `/mydashboard/`, `/marketplace/`, `/suppliers` or
  `/company/` are accepted, never another site or Packages itself.
- Fixed with it: the "package is active" confirmation used to disappear as
  soon as the page refreshed after activation.

## Rules (Package Manager catalog)

For each package, against the paid packages the company holds **on the same
marketplaces** (packages on other marketplaces are independent):

| Situation | Result |
| --- | --- |
| Nothing paid held on those marketplaces | **New purchase**, full price |
| The package includes everything held and more (marketplaces, posts, services or a longer term) | **Upgrade**: unused time of the current package(s) is credited and deducted from the price; they end when the upgrade activates |
| Same level as what is held, in its **last 14 days** or after it ends | **Renewal**, full price; the new term starts when the current one ends, so no days are lost or doubled |
| Same level, earlier than 14 days before the end | Refused: "You already have this package until … You can renew it from …" |
| Missing anything the held package has | Refused: not an upgrade |
| A renewal is already paid and scheduled | Refused |
| Credit covers the whole upgrade price | Refused: contact the sales desk |

Post allowance: an upgrade continues the term of the package(s) it replaces, so
posts already made still count against the higher limit (an upgrade from 1 to 2
posts with 1 used allows 1 more). A renewal or a new purchase after expiry
starts a fresh term with its full allowance; earlier products stay online.

Credit = amount paid × share of the term still unused (a paid renewal that has
not started yet is credited in full), converted at the shared exchange rate.

## One open payment at a time

Per company and marketplace (per person during Become a seller), at most one
checkout can be payable:

- the same package on card **resumes** the open card session; Chapa always opens a
  **fresh** checkout, closing the open one first (a cancelled Chapa link cannot be
  reused);
- choosing anything else first **closes** the open one (card session expired,
  Chapa transaction cancelled); if it cannot be closed (the buyer may be paying
  right now) the new payment is refused with "payment in progress";
- a pending **bank-transfer** request is never closed automatically (money may
  already be wired); the buyer withdraws it on the Packages page.

During Become a seller, a successful payment not yet used to create the
workspace blocks any new payment; the buyer finishes their business details.

## Last line of defence

When money arrives, activation re-checks the purchase against what the company
holds **now**. A second payment for something already held (two tabs, two
gateways, a race) is not activated: it is held for review (Chapa: Admin →
Payments → Needs review; card: Package Manager requests) and admins get a
**Payment alert** to refund it. After a workspace is created, any other paid
onboarding payment by the same person is flagged the same way.

## Seller dashboard

- Package buttons read **Upgrade** (with the credit), **Renew package** (with the
  start date), **Choose payment method**. When a package can't be bought, the
  button is replaced by a short status note (**Current package**, **Included in
  your package**, **Not an upgrade**) with the reason underneath.
- On phones, a marketplace's packages scroll sideways (swipe or tap the dots,
  with a "2 of 5 packages" counter); a vertical swipe on a card still scrolls
  the page. Arrow buttons appear from the `sm` breakpoint up.
- The payment dialog shows the upgrade credit or the renewal start date and the
  exact amount for each method (ETB via Chapa, USD via card).
- **Checkout sheet (2026-11-10).** The payment dialog is titled **Checkout**: a
  bottom sheet on phones (never wider than the screen), a centred card from `sm`
  up. It has three parts:
  1. An order summary in the marketplace's colours: package name, marketplace,
     length, product posts, and **Total due**, which follows the chosen method
     (ETB for Chapa/ArifPay, USD for card), with the package price underneath
     when the two differ.
  2. **Payment method**: a radio list (ArifPay when enabled, Chapa, Card), each
     with its own amount. The first method available is preselected (Chapa or
     ArifPay for Ethiopian businesses, Card otherwise). Chapa is disabled above
     its ETB limit. Arrow keys move the choice.
  3. One pay button in the footer, e.g. **Pay ETB 1.00 with Chapa** or **Pay
     $0.01 by card**, with **Cancel** beside it.

  Choosing a method no longer leaves the site; only the pay button does.
  Escape, the close button or a tap on the backdrop closes the sheet, except
  while a checkout is starting.
- **Phone width fix (2026-11-10).** Opening a marketplace with more than one
  package used to make the page wider than the phone (e.g. 757px on a 320px
  screen): the package cards' screen-reader labels (`sr-only`, absolutely
  positioned) escaped the sideways slider's clip, and mobile Chrome widened the
  area fixed elements fill. The bottom nav and the Checkout sheet then ran past
  the right edge. The slider track is now `position: relative`, which keeps
  those labels inside it, and the sheet is sized to the screen (`100vw`) as a
  safeguard. When a slider holds absolutely positioned content, give the
  scrolling element `position: relative`.
- A **Payment in progress** box lists open payments with **Continue payment**,
  **Cancel payment**, or for bank transfers **Invoice** and **Withdraw request**.

## Legacy catalog (public /packages page)

The legacy seller catalog keeps its existing upgrade rule (a higher package that
preserves current features). It now also has one open payment per company and
track across card and Chapa, and a second payment for a package that is still
active with allowance left is refused at activation and sent to admins for refund.

## Keeping payment status current (and cheap)

Open card and Chapa payments are re-checked with the providers when the
Packages page loads, when the tab regains focus, and before any pay or cancel
action, so a payment whose webhook was missed is activated instead of offered
again. The page's 15-second background refresh only re-reads subscription
status from the database. On page loads, a Chapa payment checked in the last
15 seconds is not re-asked, and several open payments are checked in parallel;
pay and cancel actions always check fresh.
