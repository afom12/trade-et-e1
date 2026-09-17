# Feature: B2B Product Posting & B2B Product Management

## International B2B marketplace delivery

- The International B2B marketplace includes its initial approved-product catalog and masked public supplier directory in server-rendered HTML.
- Signed-out visits do not require browser requests to the admin-products or supplier-directory APIs for initial content.
- Supplier identity and contact visibility remains enforced server-side. Authenticated visitors may refresh the supplier directory after session resolution to apply package and grant entitlements.
- Public marketplace product and supplier data may be cached briefly and shares invalidation tags with the corresponding admin mutation flows.
- The initial approved RFQ feed is server-rendered; it must not wait for a browser API request. RFQ mutations invalidate the public feed cache.
- The dedicated International B2B product catalog server-renders its first 30 products for URL search/category filters and supplies cursor metadata for additional pages.
- The signed-out supplier directory must render a server-provided masked projection; authenticated supplier identity and contact access remains entitlement-aware and server-authorized.
- Approved database product-detail pages must render product facts and images in the initial server response without an initial browser product request.
- Product cards on the main B2B marketplace and dedicated catalog, plus the primary image on B2B product-detail pages, display the listing's supplier phone number in a responsive pill overlapping the lower image edge. Long or multiple contact values truncate within the available width, with the complete value available as accessible label and hover text.
- The product-detail **Contact Supplier** action always opens the shared lead form with the exact product title, quantity, product ID, and supplier routing context. Authentication or buyer-package requirements are explained within the form at submission time with a direct next-step action rather than making the button appear inactive.
- The International B2B product catalog and B2B product detail pages provide a **Share Product** action that bundles the direct product link together with a rich detail caption (product name, description, price, MOQ, supplier name, origin location, category, and verified badge) for 1-click clipboard copying, WhatsApp, Telegram, or native device sharing.

## Overview

High-performance product posting and admin B2B product moderation workflow. Engineered for sub-50ms canvas image compression, zero-latency optimistic status updates, 1-click preset listing generation, and multi-select bulk actions.

---

## Key Components & Routes

### 1. Product Posting Page (`/add-listing`)
- **Location**: `app/(main)/add-listing/page.tsx`
- **Capabilities**:
  - **Sub-50ms Canvas Image Optimizer**: Resizes uploaded images on device canvas to lightweight JPEG/WebP format before submission.
  - **1-Click Fast Presets**: Pre-fills product details for common Ethiopian export commodities (Coffee, Sesame, Pulses, Textile) in 1ms.
  - **Live Preview Card**: Renders real-time visual representation of how the listing appears on TradeEthiopia B2B Marketplace.
  - **Optimistic State Feedback**: Provides immediate submit state transitions without full-page reloads.

### 2. Supplier Dashboard: Post Product Wizard (`/mydashboard/international-b2b/post-product`)
- **Location**: `app/(userDashboard)/mydashboard/international-b2b/(dashboard)/post-product/`
- **Access**: Requires authenticated supplier with active International B2B company membership
- **Capabilities**:
  - **4-Step Wizard Flow**: Product Details → Pricing & Logistics → Images & Contact → Review & Submit
  - **Step 1 — Product Details**: Product name, description, quality grade selector (Grade 1/2/3, Premium, Standard, Organic Certified), category dropdown (Coffee, Oilseeds, Pulses, Spices, Leather, Textiles, Minerals, Machinery, etc.)
  - **Step 2 — Pricing & Logistics**: Price with USD/ETB/EUR currency selector, supply quantity, payment terms (LC, TT, Escrow, CAD, Negotiable), destination port/city, origin location
  - **Step 3 — Images & Contact**: Drag-and-drop image upload via `/api/upload` (Appwrite Storage), contact phone (required), contact email (optional)
  - **Step 4 — Review & Submit**: Full marketplace preview card showing how the product will appear, submission to `/api/company/b2b-products`, success state with "Post Another" / "View Listings" CTAs
  - **Validation**: Inline field-level validation with error states per step
  - **Responsive**: Full-width stacked layout on mobile, 2-column grids on desktop
  - **Theme**: Emerald/green B2B accent colors, glassmorphic card containers, progress stepper with connecting lines

### 3. Admin B2B Product Management (`/dashboard/products`)
- **Location**: `app/(dashboard)/dashboard/products/page.tsx`
- **Capabilities**:
  - **Zero-Latency Optimistic UI**: Status toggles (`Approve`, `Reject`, `Delete`) update the table and KPI counters instantly (0ms lag) before background network requests complete.
  - **Multi-Select Bulk Actions**: Checkbox selection for multi-product bulk approval, rejection, or deletion.
  - **KPI Metric Highlights**: Real-time counter widgets for Total B2B Products, Active/Approved, Pending Review, and Rejected listings.
  - **Multi-Marketplace Track Switcher**: Filters between Global B2B Exports, Local Ethiopian B2B Wholesale, and Retail B2C listings.
  - **Real-Time Debounced Search**: Instant text search across product titles, supplier phone numbers, emails, and quality parameters.

---

## API Integration

- `POST /api/company/b2b-products`: Supplier-side product creation with company membership validation, listing cap enforcement, and PENDING status default.
- `GET /api/company/b2b-products`: Retrieves company's B2B product listings.
- `PATCH /api/company/b2b-products`: Updates product attributes, re-sets status to PENDING on approved listing edits.
- `DELETE /api/company/b2b-products`: Removes product listing (requires company manager role).
- `POST /api/upload`: Image upload to Appwrite Storage with fallback placeholder.
- `POST /api/admin/products`: Admin-side product posting and database insertion.
- `GET /api/admin/products`: Admin retrieval with category, status, and search filters.
- `PATCH /api/admin/products`: Admin status updates (`APPROVED`, `PENDING`, `REJECTED`).
- `DELETE /api/admin/products?id=<id>`: Admin product deletion.

---

## Mobile Navigation & Sliding Category Rail

- **Export Sectors Rail**: The mobile catalog view at `/marketplace/b2b/products` renders a horizontal category quick-navigation strip (`data-testid="b2b-mobile-categories"`).
- **Professional Spacing**: Container spacing provides generous edge clearance (`px-4 sm:px-6 pt-3 pb-2.5`) with no negative margin offset (`-mx-3.5` removed), preventing edge clipping on mobile screens.
- **Centrally Aligned Category Pills**: Category buttons use symmetrical `inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5` styling with centered icons and category labels.
- **Quick Reset & Return Controls**: When a non-default category is active, both an inline header "Reset" button and an active category return pill allow 1-tap reset to "All Categories".

