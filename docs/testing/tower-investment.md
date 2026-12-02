# Tower investment testing

`tests/tower-media.spec.ts` exercises the local preview at `/investment` at 1440px and 390px widths, including overflow checks, gallery expansion, modal next/close controls, and deferred video loading. No page-enable environment flag is required.

For local or staging visual/UAT checks, use a non-production database and SMTP test recipient. Verify mobile/tablet/desktop layouts, keyboard navigation, server validation, acknowledgement delivery, admin filtering, status changes, notes, follow-up dates, and CSV escaping. The page retains noindex metadata pending publication approval.

Before launch, CEO-approved image files and final copy must be visually reviewed at common viewport sizes. Confirm the canonical host, social preview image, sitemap inclusion, navigation placements, and indexing only as part of the approval release.
