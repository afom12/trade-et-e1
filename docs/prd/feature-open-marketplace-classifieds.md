# Feature: Open Marketplace Classifieds & Ad Posting

## Summary

The Open Marketplace feature enables authenticated sellers to post simple retail listings on the local marketplace (`/marketplace/local`) while maintaining platform trust and unified identity. The client journey models a dedicated Local Market package, but production entitlement enforcement remains pending the package-service integration.

After authentication, sellers can:
- Post classified ads with photos, pricing, category, and contact phone.
- Manage active, pending, and archived ads in a unified **My Classified Ads** dashboard (`/mydashboard/my-ads`).
- Receive buyer calls and lead inquiries directly on their ads.

## Actor Model & Permissions

| Actor | Posting Capability | Verification Badge | Company Entity Required |
|---|---|---|---|
| **Guest** | Browses ads, calls sellers | None | No |
| **Registered User** | Posts Local Marketplace retail listings during the package-integration transition | Basic member status | No |
| **Verified Supplier** | Posts classifieds + B2B wholesale listings | ✅ Verified Badge | Yes (Company registered & approved) |
| **Admin** | Moderates ads, reviews reports | Admin controls | N/A |

## Data & Schema Changes

`LocalProduct` model additive enhancements:
- `subcategory String?`: Detailed classification (e.g., "Cars & SUVs", "Smartphones").
- `sellerName String?`: Display name for individual sellers.
- `sellerPhone String?`: Contact phone number for the classified ad.
- `viewCount Int @default(0)`: Number of times the ad was viewed.
- `expiresAt DateTime?`: Auto-expiry timestamp (default 30 days).
- Index `@@index([userId, status])`: Optimized query performance for "My Ads" dashboard.

All database migrations are purely additive and preserve existing data.

## API Endpoints

- `POST /api/marketplace/local/post`: Validates ad details with Zod and creates a `track: B2C_RETAIL` listing linked to the current `userId` and their active company. It is package-only (2026-10-14): it requires an active `LOCAL_SHOP` package, and the package's listing allowance caps live ads. Local B2B access is not accepted as a substitute. `GET` on the same path reports whether the user can post. Ads posted before this change stay live and editable, but republishing an archived ad needs a package with a free slot. See `docs/api/product-storage-api.md`.
- `GET /api/marketplace/local/my-ads`: Returns current user's ads with status filtering (`ALL`, `APPROVED`, `PENDING`, `ARCHIVED`) and counts.
- `PATCH /api/marketplace/local/my-ads`: Allows owners to update price, photos, or mark as sold.
- `DELETE /api/marketplace/local/my-ads?id={id}`: Soft-archives an ad (`status = ARCHIVED`) preserving historical records.
- `POST /api/marketplace/local/[id]/view`: Atomic increment of view counter.

## User Experience Flow

1. **Category Selection**: Visual category card selector with Ethiopian subcategories.
2. **Details**: Title, condition pills, brand, price in ETB, and description.
3. **Photos**: Multi-image drag-and-drop with client-side WebP compression and cover photo selection.
4. **Location & Contact**: Region/city dropdowns and phone number with Ethiopian prefix (+251).
5. **Review & Publish**: Live card preview with classifieds safety guidelines and one-click publishing.
6. **Celebration Screen**: Confirms published status with links to view in feed or manage in dashboard.

Local Marketplace B2C and Local B2B wholesale are independent products. Their
package coverage, posting permissions, listing limits, and checkout items must
remain separate. The package service will become the authoritative entitlement
boundary when its dedicated Local Marketplace identifier is available.

## Dynamic Category-Specific Faceted Filtering

On `/marketplace/local/products`:
- **Conditional Category Showcase vs. Top Filter Toolbar**:
  - **No Category Selected (`All Categories`)**: The secondary filter dropdown row is hidden completely. The catalog displays a prominent, high-contrast Category Showcase strip featuring modern category pills with crisp icon badges, keeping the catalog clean, spacious, and inviting for discovery.
  - **Category Selected**: The category strip is hidden to prevent redundancy and reclaim vertical space. The compact filter dropdown row is elevated directly to the top of the listings view.
  - **Active Category Indicator & Return Pill**: When a category is active, the filter row starts with an interactive category pill (`← Category: [Name] ✕`) with one-click return to "All Categories" (which instantly restores the category showcase).
- **Single-Row Professional Filter Toolbar**:
  - All category breakdown, subcategories, brand, price, location, and specification filters are organized strictly in **one unified, compact toolbar row** directly below category selection.
  - Subcategories are elevated to a first-class **Subcategory dropdown pill** alongside Brand, Price, Location, and Specs, eliminating multi-row page pushing and cluttered vertical strips.
- **Comfortable Subcategories Dropdown Panel**:
  - Clicking the `Subcategory` pill opens an unclipped, comfortable panel positioned directly beneath the toolbar.
  - Features an instant search input when subcategories exceed 6 items, enabling quick keyword filtering among dozens of specific classifications.
  - Clean card tiles with emerald checkmark indicators for the currently selected subcategory, plus an "All [Category]" reset tile.
- **Context-Aware Specification Facets**:
  - Subcategory selection unlocks deep specification facets (e.g., Laptops: *Brand, RAM, Storage SSD, Screen Size, Processor*; Vehicles: *Make, Transmission, Fuel Type, Body Type*).
  - Brand and Specs dropdown pills provide dedicated search, selection chips, and clear actions.
  - When "All Filters" is opened (on desktop as an expanded toolbar panel and on mobile as a sliding drawer), it dynamically presents the full suite of detailed specification filter cards tailored to the chosen category and subcategory, alongside interactive subcategory switchers, price range, location, and condition controls.
- **Adaptive Price Range Presets**:
  - Automatically scales presets to match category value expectations (e.g., Vehicles in hundreds of thousands to millions ETB vs. Electronics in tens of thousands vs. Fashion in thousands).
  - Supports numeric Min and Max custom inputs.
- **Location, Condition & Trust**:
  - Multi-pill selection for Ethiopian locations (Addis Ababa sub-cities and regional hubs).
  - Condition pills (Brand New, Like New, Refurbished, Used).
  - Verified sellers only toggle (checked by TradeEthiopia).
- **Synchronized Filter State & URL**:
  - Active filter states are clearly displayed directly on the primary toolbar pills with active counts and badges (e.g. `Subcategory: [Selected]`, `Brand (1)`, `Price: [Range]`), keeping the catalog view clean and free of redundant chip rows.
  - Active facets sync with URL search params (`?category=...&subcategory=...&location=...&minPrice=...&maxPrice=...&condition=...`) preserving search query (`q`) and mobile drawer (`panel`) states without destructive overwrite.
- **Toolbar Sort & View Mode Pill Controls**:
  - Pill dropdown featuring a green sliders icon (`SlidersHorizontal`), selected sort state label (defaulting to "Most Active / Newest"), and chevron arrow.
  - Compact rounded pill view toggle with emerald circular active indicators switching smoothly between 4-tile Grid and List views.
- **Infinite Scrolling**:
  - Preserves continuous 32-item cursor batches seamlessly under all active filter combinations.

## Real Data Local Product Detail Experience (`/marketplace/local/product/[id]`)

The local product detail page is engineered specifically for open classifieds, sourcing 100% genuine database records from PostgreSQL (`LocalProduct`):

- **Complete Schema Binding**:
  - Eliminates all hardcoded placeholder values.
  - Dynamically binds: `title`, `price` (ETB), `description`, `location`, `condition`, `brand`, `subcategory`, `category`, `images`, `sellerName`, `sellerCompany`, `sellerPhone`, `contact`, `viewCount`, `createdAt`, `moq`, and `track`.
- **Interactive Multi-Photo Gallery**:
  - Parses real JSON photo arrays (`images`) with safe fallback to primary `image` or placeholder.
  - Interactive thumbnail strip with active emerald focus ring, previewing up to 8 real product photos.
  - Fullscreen photo modal overlay with photo navigation controls and zoom capability.
- **Classifieds Contact & Lead Conversion**:
  - **Phone Privacy & Click-to-Reveal**: Displays masked seller phone (e.g., `+251 91 ••• ••••`) with a prominent "Show Phone Number" button that unmasks and triggers native `tel:` dialer.
  - **Direct WhatsApp Chat**: One-click direct messaging pre-filling classified inquiry with product title and listing URL.
  - **Share Sheet**: Native Web Share API integration with automatic fallback to clipboard URL copying with toast feedback.
  - **Classifieds Safety Advice**: Integrated buyer safety tips (inspect in person, public meeting, no advance wire transfer).
- **Listing Metrics & Trust**:
  - Real view counter (`Eye` icon with `product.viewCount` views).
  - Relative posting time (`formatTimeAgo`, e.g. "Posted 2 hours ago", "Posted yesterday") with exact calendar date tooltip.
  - Real seller verification badges ("TradeEthiopia Verified" vs "Member Seller").
- **Dynamic Category & Related Listings**:
  - Breadcrumb navigation adhering to normalized category mapping across all catalog categories.
  - Real-time related listings query (`/api/marketplace/local/sync?category=...&limit=4`) rendering authentic nearby ads rather than mock cards.
