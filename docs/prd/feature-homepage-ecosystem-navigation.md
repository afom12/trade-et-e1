# Homepage Ecosystem Navigation

## Purpose

The homepage ecosystem cards direct users to TradeEthiopia marketplaces and partner platforms.

## Desktop ecosystem destinations

| Card | Destination |
| --- | --- |
| Ethio-International Expo | `http://ethiointernationalexpo.com/` |
| TESBINN Training | `https://tesbinn.com` |
| Enisra Jobs | `https://enisra.com` |
| Import Export Deals | `/marketplace/b2b` |
| TEM E-Commerce | `/marketplace/local` |

## Responsive behavior

The matching TESBINN Training, Enisra Jobs, and Import/Export Deals shortcuts in the mobile homepage service grid use the same destinations as the desktop ecosystem cards.

External partner links navigate to their partner domains. Marketplace links remain internal Next.js routes.

## Business hubs

The homepage displays nine regional Business Hub cards. On desktop, the section is placed directly under the featured promotions / ad showcase section above the statistics bar; on mobile, it is positioned directly above the partner strip before the footer. Each card opens a reusable hub-routing page where the visitor selects a location, product/service/traveler category, and intent before confirming the Telegram handoff.

TradeEthiopia stores no chat or informal request content in this routing flow. Until a Telegram bot is available, the confirmation step generates a structured, hashtagged community post that the visitor can copy before joining the existing Telegram group. The visitor is instructed to paste it in the matching country topic, or General when that topic is unavailable. The final handoff requires acknowledgment of lawful-use, customs, airline, and import/export obligations before opening the Telegram invite in a separate tab.

The final action opens the existing TradeEthiopia Telegram community invite directly. Users copy the prepared request before joining, then paste it into the matching country topic or General. Selecting an `Other` location, product, or service reveals a required free-text field, and the visitor cannot continue until it contains a value.

The compact `Join our Community` action opens Telegram directly. As an alternative, `Support Post` opens WhatsApp for `+251 904 944 444` with the same structured request prefilled. The visitor reviews and sends the message in WhatsApp; TradeEthiopia does not send it automatically or store it. Both communication actions remain disabled until the visitor accepts the safety and compliance acknowledgment.

On both mobile and desktop, the cards display in a compact, one-row horizontal sliding rail with snap points, smooth scrolling, and desktop chevron navigation buttons. Cards feature compact dimensions (~180–200px width, ~28px header, ~24–28px container height) so visitors can quickly scan destinations without vertical page bloat. Regional graphics are displayed fully uncropped using contained image fitting with soft neutral backgrounds and padding.
## Homepage performance requirements

- Homepage product queries must use bounded result sets sized for the rendered sections; the page must not download the full public catalog.
- Products, verified suppliers, and promotions must be included in the server-rendered response without requiring browser-side API requests.
- Product and promotion imagery must use the Next.js image pipeline so responsive AVIF/WebP variants and the configured image cache are used.
- Static homepage sections must remain Server Components unless browser state or event handling is required.
- Public promotional content may be cached at the edge for five minutes and served stale while it is revalidated. Admin changes can therefore take up to five minutes to appear on the public homepage.
- The active promotion with the lowest `displayOrder` controls the compact advertisement below Latest Products, including its badge, optional title/highlight, poster, video, CTA label, and CTA destination. The compact card intentionally omits the promotion description to preserve its reduced height; the full promotional showcase can still display that description. When no promotion is featured, the compact advertisement is hidden.
- Latest Products is a curated cross-marketplace feed. It combines only approved International B2B, Local B2B, Local B2C, and African records explicitly marked Latest, orders them by listing creation time, and links every card to its source marketplace detail page.
- Source badges use compact, single-line marketplace names; International listings display exactly `International B2B` without wrapping.
- Promotional video playback treats media removal during modal close, slide changes, or navigation as an expected cancellation. Interrupted `play()` promises do not surface as runtime errors, and browser autoplay restrictions still fall back to muted playback.
