# TradeEthiopia Tower investment opportunity

## Supplied media preview (10 November 2026)

Tower images use pre-generated 480/800/1280px WebP variants, served directly through a page-specific Next Image loader. This avoids first-request AVIF conversion latency, preserves responsive source selection and lazy gallery loading, and keeps original JPEGs intact. The hero is prioritized; the video uses an 800px WebP poster and the full-screen viewer only mounts its image after opening. Regenerate variants with `node scripts/optimize-tower-images.mjs` after replacing source JPEGs.

The same page is also available at `/investment`. It includes the twelve user-supplied JPEG proposal boards/renderings and the supplied MP4 under `public/media/tower/`. The dusk rendering supplies the hero; a responsive native video player uses a daylight poster, inline mobile playback, controls, and `preload="none"` to avoid downloading the 27 MB film before playback. Gallery highlights expand to all twelve images. A modal viewer supports Escape, previous/next buttons, arrow keys, and contained full-image viewing so presentation boards are readable. Existing original route and enquiry behavior are preserved.

These files were supplied for the preview; this does not constitute final publication approval. Proposal-board estimates remain preliminary, and public release still requires CEO approval. No financial figures were extracted into promotional copy.

## Status and publication control

**Public since 2026-11-12.** The page and submission endpoint no longer require a page-enable environment flag; the product owner approved publishing. The canonical address is `/investment`; the earlier `/investment-` address redirects there permanently. The page retains `noindex` metadata, and no homepage, header, footer, or sitemap link is added. The `noindex` metadata keeps the page out of search results until indexing is decided; it does not restrict access.

Open items: add navigation/homepage/footer placements if wanted, and decide whether search engines may index the page. No returns, yields, valuation, delivery date, or financial commitment may be added without separate legal and management approval.

## Public experience

Route: `/investment-opportunities/tradethiopia-tower`

The responsive navy/gold landing page communicates the proposed-development status, preliminary mixed-use vision, twelve conceptual facilities, five participation pathways, and material disclaimers. The confidential enquiry form captures identity, organization, country, investment category, partnership preference, indicative capacity, and a message.

## Management workflow

Queue loading and saving failures display an inline error and retry action instead of an uncaught runtime overlay. The development Prisma cache refreshes when the Tower model is introduced, preventing an older hot-reloaded client from lacking the enquiry delegate. Failed queue database reads return a generic JSON 503 response without database details.

Authorized administrators use `/dashboard/tower-investors` to search, filter, export the current result set to CSV, assign owners, set follow-up dates, add internal notes, and move enquiries through `NEW`, `REVIEWING`, `CONTACTED`, `QUALIFIED`, `CLOSED`, or `DECLINED`.

## Acceptance notes

- Enquiries are non-binding expressions of interest, not investment agreements.
- Form data is validated server-side, rate limited, and protected by a honeypot.
- Public APIs never expose saved enquiries.
- Email delivery failures do not discard a saved enquiry and are recorded for operations.
- The admin notification recipient is `TOWER_INVESTMENT_ADMIN_EMAIL`, falling back to the existing admin/SMTP address.
