# Feature: Seller Track Onboarding

## Summary

Paid online packages offer Stripe card checkout and Chapa hosted checkout.
Chapa converts the server-owned multi-plan total to ETB, verifies the provider
transaction, and preserves paid plan snapshots until company creation. The
business-details submission claims the payment once and atomically activates
all included marketplace subscriptions.

Before payment, the seller selects their business country from the complete
ISO country list. Ethiopia shows Chapa alongside card payment; every other
country shows card payment. The exact selection prefills the country field in
the later business-details form. Selecting a country does not start a payment:
the seller must explicitly choose Chapa or card before either checkout opens.

`Become a Seller` now supports track-specific onboarding entry points:

The company setup form (updated 2026-10-15) has the same three sections as the main-branch form: **Company Identity** (legal name, display name, registration number, TIN number, country code), **Location & Contact** (region, city, address line 1 and 2, phone, email, website) and **Verification** (business license, TIN certificate, up to 3 supporting documents, "Submit for verification now", and "Apply for trust badge"). Required: legal name, display name, country, region, city, address line 1, phone and email. Each step is checked before Continue. Submitting for verification needs both documents; turning it off saves the company as a draft so the seller can verify later. The title still reflects the chosen markets (Local, Global, or Local + Global seller setup). **Create Company** creates the company and settles the package cart in one request, uploads the documents, optionally submits them for verification, and then opens the seller dashboard. If a document step fails after the company exists, a retry never creates a second company, and the seller can continue to the dashboard and verify later.

- Local Ecommerce
- International B2B
- Global

## Navigation Behavior

- In desktop mega menu, each track is clickable.
- Hovering a track updates contextual preview content in the mega panel.
- Clicking a track navigates to a dedicated onboarding page:
  - `/onboarding/local-ecommerce`
  - `/onboarding/international-b2b`
  - `/onboarding/global`

## Entry and sign-in (updated 2026-10-29)

Browsing is open to everyone. Sign-in is asked only at an action, and the user
always comes back to where they started:

- **One account, no role step.** The "How will you use TradeEthiopia?" screen is no longer shown.
  Every account can buy; selling is unlocked by the Sell journey. Roles chosen earlier are kept.
- **Sign-up returns like sign-in.** Email and Google sign-up go to the `callbackUrl`, not to
  `/mydashboard`. `/sign-in?tab=signup` opens on account creation (the former `/sign-up` links
  went to a missing page).
- **Sell while signed out.** The Sell window shows "Sign in to start selling". Sign-in returns to
  the same page with `?sell=1` (and `sell_market` when a market was chosen); `SellIntentResume`
  in the public layout opens the journey and removes the flag. The "Become a seller" menu tracks
  and the home hero button use the same intent, so they no longer open the documents page.
- **Save while signed out.** Sign-in returns to the same page with `save_after_sign_in`, and the
  product is saved (never un-saved) once the page loads.
- **Global Market cart (2026-10-30).** Adding to the cart needs no account (it is kept in the
  browser). At checkout a signed-out visitor sees **Sign in to checkout** and returns to
  `/global/cart` with the cart intact; a session that expired mid-checkout does the same instead
  of showing "Unauthorized". The Local Market is classifieds (contact the seller) and has no cart.
- **Contact supplier while signed out** returns to the same page, filters included, and the
  contact window reopens with the same product, supplier and item (`lib/pending-contact.ts`,
  kept for this tab for 30 minutes, used once; `PendingContactResume` in the public layout).

**Dashboard button** (`/mydashboard`): one seller company → its seller dashboard; no company but
a paid, unfinished seller payment → business details; no company → buyer dashboard; several
companies or an admin → workspace chooser (the buyer workspace is always listed).

## Documents after onboarding (updated 2026-10-29)

Sellers can use everything their package allows from day one; verification
happens afterwards and never blocks selling.

- **Asked once.** The business-details form is shown only before a company exists. Once it does,
  no link opens it again; profile and documents are finished from the dashboard
  (**Company profile**, **Documents**).
- **Documents can wait.** "Submit for verification now" is on by default. Turning it off lets the
  seller create the account without documents; the form's error says so when a required
  document is missing.
- **Photos from the Documents page (2026-11-10).** On touch devices each document row has a
  **Photo** button next to **Upload**; it opens the rear camera (`capture="environment"`).
  Photos are compressed before upload.
- **Dashboard reminder** (`lib/seller-verification-reminder.ts`), shown on the dashboard home and
  the Documents page, and nothing once approved:

  | Situation | Shown |
  | --- | --- |
  | Trade License or TIN Certificate missing | "Add your …" with **Add documents** |
  | Both uploaded, not yet sent | "Send your documents for review" with **Send for review** |
  | In review (or escalated) | "Documents under review" (information only) |
  | Admin rejected | "Please update your documents" with the admin's reason and **Update documents** |
  | Approved | Nothing |

- **Sent for review automatically.** On the Documents page, uploading a document that completes
  the required pair sends the company for review (`PATCH /api/company/documents`, `submit`),
  including after a rejection, so a re-upload goes straight back to the admins.

## Admin review: approve, ask for changes, lock (updated 2026-10-29)

- **Approve** → Verified badge. **Ask for changes** (the former "Rejected") → the seller keeps
  working and sees the admin's reason with **Update documents**.
- **Lock seller** (serious problems only, reason required) → the seller's listings, product pages
  and public profile are hidden ("This seller is temporarily unavailable"), posting and messages
  in both directions are refused, and every seller page shows the reason with **Contact support**.
  Nothing is deleted; packages keep running. **Unlock seller** restores everything.
- A lock wins over documents: approving or re-submitting documents never unlocks.

Details: `docs/api/admin-company-verifications-api.md`, `docs/runbooks/seller-lock.md`,
`docs/architecture/company-lock-schema.md`.

## Sell mode for existing sellers

For a signed-in user who already belongs to a seller company, choosing **Sell** / **Seller Mode** (header, mobile bottom nav, buyer dashboard) is the whole step. The modal checks `/api/user/seller-status` once per open, shows a short "Opening your seller dashboard…" state, and goes straight to the seller dashboard. There is no market, plan or review step. The dashboard opens on the Local B2B tab when Sell was opened from a local marketplace page, otherwise on International B2B (`resolveSellerModeDashboard` in `lib/seller-market-streams.ts`). The seller chooses the marketplace for each post on Post Product, and buys or renews packages from the dashboard's Packages page.

**Paid, but no company yet (updated 2026-10-29).** A signed-in user who has paid for seller packages through Chapa but has not finished business details is never shown the marketplace list again. `/api/user/seller-status` returns `onboardingResumePath`, and Sell opens that business-details page ("Payment received. Opening your business details…"). If a recent Chapa checkout is still open, the server asks Chapa about it first, so a payment whose return page was missed is still found.

The onboarding pages apply the same rule after sign-in: when the signed-in user already has a company, they redirect to the seller dashboard for the chosen market (Local Market and Local B2B open the Local tab; the rest open International), not to `/mydashboard/seller/packages`. Both paths clear any leftover saved package cart (`clearSavedPackageCart`), because that cart is only for packages picked before the company existed.

## Marketplace package journey (real catalog)

New sellers (signed out, or signed in without a company) get the three-step journey from the **Sell / Become a Supplier** entry:

1. View all marketplaces and select one or more that are not already covered by an active seller subscription. Covered marketplaces remain visible with an **Already included** status and cannot be added to the cart again.
2. For each selected marketplace, view all created packages for that specific marketplace (both standard billing term plans and custom packages created in Package Manager), and choose the desired package. Sellers can also select All Access once to cover every marketplace.
3. Review each marketplace and selected package, duration, listing limits, currency, price, and totals before continuing.

Every selected marketplace creates its own cart line reflecting the exact plan selected by the seller.
Amounts in ETB and USD are totaled separately; the journey does not perform an implicit currency conversion.
Selecting All Access replaces individual marketplace lines with one all-market cart item.
All Access is offered on the Markets and Plans steps and in its own section on the seller dashboard Packages page. Only active catalog records are offered in the journey, with their saved price, billing term, and listing allowance. Bundle detection accepts custom names/casing and packages covering all five marketplaces. Selecting the bundle carries one plan and all five markets into checkout. Because it includes Ethiopia-only markets, it is available to Ethiopian businesses under the existing country policy. Dashboard renewal links open the bundle section.

The first selection is contextual to the page where the user opens the Sell journey:
Local retail, Local wholesale, International B2B, Africa, and Global pages preselect their corresponding marketplace.
The preselection is only a convenience; users may deselect it or choose other marketplaces. Continue is disabled when
no purchasable marketplace is selected.

Seller package definitions are powered by the platform's official database package catalog (`NewPkgPlan`),
completely removing the former mock dataset. When a seller selects one or more marketplaces:
1. Local B2B (`LOCAL_B2B`): displays all created packages for Local B2B.
2. African Region (`AFRICA_B2B`): displays all created packages for Africa B2B.
3. International B2B (`INTERNATIONAL_B2B`): displays all created packages for International B2B.
4. Local Market (`LOCAL_SHOP`): displays all created packages for Local Shop (B2C).

If more than one marketplace is selected, each selected marketplace renders its own dedicated section displaying
all packages created for that market, allowing the seller to pick their preferred plan for each marketplace independently.
Global Market (`global_market`) displays an informative coming-soon notice without injecting unconfigured charges.
The cart is saved in browser storage under `trade_et_seller_package_cart` to preserve the journey across the onboarding handoff.

### Free trial for new sellers (2026-11-10)

In the Plans step, International B2B, Africa Regional, Local B2B and Local Market show a pre-selected **Free trial** card (5 free posts, 1 year, no payment) above their paid plans. Choosing only the trial skips payment and goes straight to business details, and `POST /api/onboarding/company` accepts `freeTrial: true` as a reason to create the account without payment. Paid plans for other marketplaces in the same journey are paid as usual. Details: [feature-seller-free-trial.md](feature-seller-free-trial.md).

### Plans step on phones (2026-11-10)

Below the `sm` breakpoint (640px), each marketplace's plans sit in one horizontal row so a
marketplace with many plans takes the height of one card:

- Cards snap one at a time; the next card peeks in at the right edge to show the row scrolls.
  The Free trial card (when offered) is the first card.
- Dots under the row show the position; tapping a dot scrolls to that card. Tapping a
  partly visible card selects it and slides it into place. Reopening the step (Change
  packages) scrolls to the plan chosen before.
- A card shows the title (2 lines max), term, listings and service count, a 2-line
  description, the price on its own line, and the first 4 services with "+N more".
  Product allowance and marketplace coverage are left out because the card and the
  marketplace header already show them.
- Under the row, **All N services in your selected plan** opens the full list for the
  selected plan.
- The footer shows a running total (e.g. "2 markets · Total USD 196", or "Free").

From `sm` up, the plans stay in the stacked list with full details. Component:
`features/buyer-dashboard/components/plan-scroller.tsx`.

### After Review: Payment → Business details → Seller dashboard (updated 2026-10-14)

The new-seller journey is one straight line with no second package step:

| Step | Page | What happens |
| --- | --- | --- |
| 1. Packages | Sell modal (Markets → Plans → Review) | Seller picks the marketplaces and packages |
| 2. Payment | `/seller-package-checkout` | Card (USD) packages are paid by Stripe. Skipped when the cart has no USD package |
| 3. Business details | `/onboarding/*` | One short form. A **Payment received** notice confirms what was paid |
| 4. Seller dashboard | `/mydashboard/seller?tab=local\|international` | Opens as soon as the form is submitted |

- The Review button reads **Continue to payment** when the cart has a USD package, and **Continue to
  business details** otherwise. Signed-out sellers sign in first and resume at the same step.
- Submitting the form creates the company and settles the whole cart in one transaction:
  - paid USD packages become **ACTIVE**
  - ETB packages become **PENDING** admin approval after local payment
  - free packages become **PENDING** admin activation
- The seller is no longer sent to `/mydashboard/seller/packages` to pay again.
- **Business details open only after payment (updated 2026-10-29).** The form opens when a payment
  is confirmed or being confirmed, or when every selected package is free. Otherwise
  `/onboarding/*` shows **Pay for your package first** with **Continue to payment** (when a paid
  cart is saved) or **Choose a package** (opens the Sell journey). This covers signing in from an
  onboarding link and the track links in the menu. If a payment can't be confirmed, the page offers
  **Retry confirmation** and **Go back to payment**; it no longer offers to continue without paying.
- **Enforced on the server (2026-10-29).** `POST /api/onboarding/company` refuses (`402
  PAYMENT_REQUIRED`) unless a payment is confirmed, an active free package is chosen, or (from
  2026-11-10) the free trial is chosen (`freeTrial: true`), so the rule holds even when the screens
  are bypassed. Admin-created companies are not affected.
- The payment page shows the packages, the business country and the payment buttons only. The
  former bank-transfer block and its **Confirm Payment & Proceed to Business Details** button
  (which skipped payment) are removed.
- **After Chapa (updated 2026-10-30).** Chapa opens in the same tab and, after its receipt, returns to
  the receipt page `/payment/success`: **Payment successful**, amount, references, packages, then
  **Add your business details** (or **Open your seller dashboard** if the payment already set up the
  workspace). **Change packages** on the payment page reopens the package step with the earlier
  choice. Trying again always opens a fresh Chapa checkout; an already-paid seller is sent on to
  business details instead of paying twice. Earlier behaviour (2026-10-29): Chapa returned to `/api/payments/chapa/return/{txRef}`:
  - paid: the business-details form for the chosen market, which confirms the payment
    (an existing company owner would be sent on to the seller dashboard)
  - cancelled or not paid: `/seller-package-checkout?status=cancelled`, with the same selection.
    **Try again** returns to choosing Chapa or card. The unpaid checkout is closed, so the retry
    opens a fresh Chapa checkout instead of Chapa's "reinitiate payment" page.
- The form always finishes on the seller dashboard. The former `callbackUrl` destinations
  (Post Product, marketplace pages) are no longer used.
- A user can create only one company through onboarding. A double submit cannot create a second
  workspace or reuse a payment.

API: [seller-onboarding-checkout-api.md](../api/seller-onboarding-checkout-api.md). Operations:
[seller-onboarding-payment.md](../runbooks/seller-onboarding-payment.md).

Existing package tracks never imply access to neighboring marketplaces:
`LOCAL_B2B` covers only Local B2B and `INTERNATIONAL_B2B` covers only
International B2B. Local Market, Africa Regional, and Global Market require
their own explicit entitlement identifiers from the package service. An active
all-access package may cover every marketplace only when the package service
marks that coverage explicitly.

## Onboarding Experience

Each track page includes a multi-step company creation form grouped by company schema:

1. Company Identity
2. Location & Contact
3. Verification Preferences

## Verification Upload Fields

The verification step now includes upload controls for:

- Business License
- TIN Certificate
- Other Supporting Documents

Current behavior:
- Files are uploaded to document storage and recorded against the Draft company.
- Verification submission requires both a Trade License and TIN Certificate.
- **TIN Number** is required on the Company Identity step (since 2026-11-10), in the form and in `POST /api/onboarding/company`.
- The step opens with a **Submit for verification now** switch (on by default). The Business License and TIN Certificate cards show **Required** while it is on and **Optional** while it is off.
- Each document card has **Take photo** (touch devices only; opens the rear camera with `capture="environment"`) and **Choose file** (photo or PDF). Once chosen, the card shows the file name and size, a remove button, **Retake** and **Replace**. Photos are compressed before upload. Removing a supporting document drops its slot. **Add another document** appears only when every slot holds a file (up to 3).
- **Apply for trust badge** is a second switch at the end of the step.

## Onboarding Form on Phones (< `sm`) (updated 2026-11-10)

The form is laid out like a mobile app so the fields start near the top of the screen:

- There is no green hero banner (removed 2026-11-10 on all screen sizes). The form's setup title (for example "Global seller setup") is the page heading. **Why Join Our Platform?** and **How It Works** are shown from tablet width up.
- The form header shows only the setup title and the marketplace chips.
- The 3-step stepper is replaced by a compact header: "STEP X OF 3", the step title, a one-line description, and a 3-segment bar. Tablet and desktop keep the tappable stepper.
- The package / free-trial notice is one short line (for example "Free trial · International B2B" / "5 free posts · 1 year · no payment") and shows on the first step only. "Confirming your payment…" shows on every step.
- Inputs are 44px tall, with phone-friendly keyboards and autofill: `tel` for Phone, `email` for Email, `url` for Website, and address/organization autocomplete.
- **Back** and **Continue** (or **Create Company**) are pinned just above the site's bottom tab bar. **Back** is hidden on the first step.
- On a new step, the page scrolls to the step header. On a validation error, it scrolls to the error message.

## Access Control

- Onboarding routes under `/onboarding/*` require an authenticated user session.
- Unauthenticated users are redirected to `/sign-in`.
- Selecting the Supplier role does not count as completed onboarding. A user is
  redirected away from onboarding only after an active company membership exists.

## Output

On successful submit, a company profile is created and linked to the signed-in user as `OWNER`.

## Product Category Consistency

International and Local B2B marketplace category navigation and product cards

Homepage seller calls to action render a stable signed-out destination during
server hydration, then switch authenticated users to their seller dashboard
after the client session is available.
use shared marketplace taxonomies. Existing legacy numeric IDs and free-text
Local categories are normalized from the product name, description, quality,
stored category, and canonical posting ID. Supplier posting keeps its detailed
category choices, while public cards group them into stable buyer-facing
marketplace categories. Admin category selectors use the same supplier posting
definitions and reset when switching marketplaces so category values cannot
leak between numeric International and text-based Local catalogs.

---

## Post-Signup Account Setup (Updated)

After a **successful sign-up**, users are redirected to `/mydashboard` in ~600ms.

### Account Setup UI (`/mydashboard` → `RoleSelector`)

New users who have not yet selected a role see a premium **Account Setup** page:

- **Design**: Full-screen gradient background (emerald-to-blue tint), ambient glow blobs, "Account Successfully Created" verification pill
- **Two role cards** (side-by-side on desktop, stacked on mobile):
  - **I'm a Buyer** — emerald gradient, lists: browse products, escrow payments, order tracking, global markets. CTA: "Continue as Buyer" → redirects to `/`
  - **I'm a Supplier** — amber/orange gradient, lists: list products, receive RFQs, verification badge, cross-border export. CTA: "Register My Business" → triggers company onboarding
- **Interactions**: Cards hover with elevation lift + accent glow, icon rotates on hover, CTA buttons shimmer
- **Trust bar**: Social proof row (50K+ users, Trusted B2B platform, Free to start)
- **Mobile**: Single-column full-width cards with tap-friendly 56px CTAs
- **Header**: "TradeEthiopia — Account Setup" branded top bar with "Back to Home" escape link

### Role Selection Flow
1. User clicks a role card
2. `POST /api/user/select-role` saves the role preference
3. If **BUYER** → `/mydashboard`, which opens the buyer dashboard
4. If **SUPPLIER** → the Sell journey opens right away (Markets → Plans → Review → Payment → Business details → Seller dashboard). Closing it leaves the role page open, and the SUPPLIER role stays saved.

New accounts get **no role at sign-up** (2026-10-14, same as `main`). The role page appears only for a signed-in user with no roles, no company and no admin workspace (`shouldShowRoleSelector`). A sign-up hook that gave every new account the BUYER role skipped this page and was removed. Accounts created while it was active keep their BUYER role.
