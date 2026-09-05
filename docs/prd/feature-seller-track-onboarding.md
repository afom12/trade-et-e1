# Feature: Seller Track Onboarding

## Summary

`Become a Seller` now supports track-specific onboarding entry points:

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
3. If **BUYER** → redirect to `/` (home)
4. If **SUPPLIER** → `router.refresh()` which re-evaluates company state and routes to appropriate onboarding or dashboard flow
