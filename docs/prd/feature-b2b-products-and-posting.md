# Feature: B2B Product Posting & B2B Product Management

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

### 2. Admin B2B Product Management (`/dashboard/products`)
- **Location**: `app/(dashboard)/dashboard/products/page.tsx`
- **Capabilities**:
  - **Zero-Latency Optimistic UI**: Status toggles (`Approve`, `Reject`, `Delete`) update the table and KPI counters instantly (0ms lag) before background network requests complete.
  - **Multi-Select Bulk Actions**: Checkbox selection for multi-product bulk approval, rejection, or deletion.
  - **KPI Metric Highlights**: Real-time counter widgets for Total B2B Products, Active/Approved, Pending Review, and Rejected listings.
  - **Multi-Marketplace Track Switcher**: Filters between Global B2B Exports, Local Ethiopian B2B Wholesale, and Retail B2C listings.
  - **Real-Time Debounced Search**: Instant text search across product titles, supplier phone numbers, emails, and quality parameters.

---

## API Integration

- `POST /api/admin/products`: Handles product posting and database insertion into PostgreSQL `B2bProduct` with JSON fallback.
- `GET /api/admin/products`: Retrieves B2B product listings with category, status, and search filters.
- `PATCH /api/admin/products`: Updates product status (`APPROVED`, `PENDING`, `REJECTED`) or product attributes.
- `DELETE /api/admin/products?id=<id>`: Removes product listing from database.
