# Admin company setup

## Problem

Many suppliers do not know how to build their TradeEthiopia profile. The admin
team needs to create the company, fill its storefront and post its first
products on its behalf, and buyers must never see an empty profile.

## Users

TradeEthiopia admins (platform admin role) in the admin dashboard.

## Flow

1. **Suppliers → Add Supplier Company** opens `/dashboard/suppliers/new`, a
   three-step wizard: company name and marketplace; city and contact (city and
   a phone or email are required); review with verification status. A live
   supplier-card preview updates as the admin types.
2. Creating the company opens its setup journey,
   `/dashboard/suppliers/{companyId}`. The journey shows:
   - a header with logo, status, a completeness ring and whether the company
     is live for buyers;
   - the required items still missing, each linking to its step;
   - nine steps: About & identity, Logo & images, Company facts, Export &
     logistics, Certifications, Contact & address, Owner account, Products,
     Verification.
3. Profile steps use the same storefront editor the company owner uses
   ("Save & Publish" on each step). Unsaved edits are kept while moving
   between steps.
4. **Owner account** lists active owners and lets the admin assign an
   existing account or create one; the supplier receives a password-setup
   link. Optional while the admin team manages the company.
5. **Products** shows approved and pending counts and the posting allowance on
   each of the company's marketplaces. "Post a product" opens the existing
   admin listing wizard. When nothing is left to post, the step offers
   "Assign a package" instead.
6. **Verification** marks the company verified (not available while the seller
   is locked).

The suppliers list shows a Profile column: completeness %, "Complete",
"Incomplete · N left" (verified) or "Not listed" (not verified), and a link to
continue setup.

## Rules

- **Package rules are unchanged.** Admin-posted products follow the same
  package and listing-allowance checks as the company posting itself
  (`lib/marketplace-posting-access.ts`). The **free trial counts**: a company
  without a package can still post its trial posts on the trial marketplaces
  (International B2B, Africa Regional, Local B2B, Local Market) while the
  trial is active. The Products step labels these as "Trial".
- **Complete profiles first** (changed 2026-11-16 from "hidden until
  complete", which left the homepage with 1 of 14 verified companies). Every
  verified company appears in the homepage Verified Suppliers list and
  `GET /api/suppliers/featured`; those with a tagline, About description,
  logo, city, a phone or email, and at least one approved listing come first.
  Incomplete ones show initials and their track. Unverified companies are not
  listed. Their own profile page (`/company/{id}`) is not affected.
- Other items (banner, facts, export details, certifications, owner) raise the
  completeness score only.

Readiness rules: `docs/architecture/admin-managed-company-profiles.md`.

## Out of scope

- Uploading images from the wizard (media fields take image URLs, as in the
  existing editor).
- Bypassing package limits for admin-managed companies.
