# Feature: Business Growth & International Trade Consultancy Landing & Intake

## Overview
A dedicated, premium public page at `/consultancy` for TradeEthiopia Group's consultancy advisory arm. Enables entrepreneurs, SMEs, exporters, importers, investors, cooperatives, and corporations to learn about consultancy packages and submit intake applications.

## Key Sections
1. **Hero Section**: Value proposition ("Get Expert Advice Before You Invest, Import, Export or Expand"), trust badges (500+ Businesses Supported, 98% Satisfaction, Confidential & NDAs, Certified Advisors), hourly baseline pricing ("From ETB 5,000/hour"), and direct smooth-scroll CTAs.
2. **Consultancy Packages Grid**: 10 numbered packages matching CEO specification and design:
   - Package 01: Initial Business Consultation (1-on-1 discovery) — ETB 5,000 / hour
   - Package 02: Executive Business Consultation (In-depth strategy) — ETB 15,000 / session
   - Package 03: Corporate & International Consultation (Multi-consultant advisory) — ETB 35,000 / session
   - Package 04: Business / Project Idea Development & Validation — From ETB 30,000
   - Package 05: Import, Export & International Market Entry — From ETB 40,000
   - Package 06: Export Readiness & International Buyer Matching — From ETB 50,000
   - Package 07: B2B Buyer / Supplier Connection & Verification — From ETB 25,000
   - Package 08: Full SME Business Setup & Registration Package — From ETB 45,000
   - Package 09: Investment-Grade Project Development & Feasibility Study — From ETB 80,000
   - Package 10: Full Business Execution & Management Support — Retainer / Custom Quote
3. **Add-On Services**: 6 modular services with clear pricing (Investor Pitch Deck, Company Profile & Branding, Export Market Research Report, B2B Buyer Outreach Campaign, Standard Operating Procedures, Financial Model & Projections).
4. **Intake Application Form & Dedicated Package Modal**:
   - Comprehensive lead collection with interactive chip selectors, responsive mobile layouts, real-time feedback, and disclaimer agreement.
   - Dedicated package application modal with compressed spacing, compact side-by-side action buttons ("Submit Application" and "Cancel"), realistic tactile styling, and elevated z-index (`z-[70]`) with bottom clearance (`pb-24`) to sit cleanly above mobile tab navigation bars.
5. **Contact Bar**: Direct phones (+251 90 494 4444, +251 90 495 5555, +251 91 100 0000), email (`consultancy@tradethiopia.com`), and website links.

## Lead Routing
- Persists to `consultancy_leads` table.
- Fires email notification to `consultancy@tradethiopia.com`.
- Sends confirmation receipt to the applicant.

## Wayfinding & Navbar Integration
The consultancy offering is directly accessible throughout platform views while maintaining a clean, uncluttered top navigation bar across all marketplaces:
1. **Default Header (Home / General)**:
   - Row 2: "Consultancy" link in `ecosystemLinks` styled uniformly with neighboring marketplace and ecosystem items.
2. **International B2B Header**:
   - Clean top header (Logo + Switcher + full-width Search + Bell, Wishlist, Auth/Login) matching platform standard without top-row CTA button clutter.
   - Mobile Drawer: Direct "Consultancy Services" link.
3. **Local Marketplace Header**:
   - Clean top header standardized to core navigation and user actions.
   - Mobile Drawer: Direct "Consultancy" link in navigation list.
4. **Africa & Global Marketplaces**:
   - Included in secondary navigation arrays (`africaMarketplaceLinks` & `globalMarketplaceLinks`).
5. **Footer**:
   - "Trade & Business Consultancy" link under B2B Solutions.

## Mobile Layout & Global Theme Alignment
- **Search Bar Suppression (Mobile & Desktop)**: The global navigation header search bar is suppressed on `/consultancy` across both mobile and desktop viewports, creating a clean advisory landing page layout without product/commodity search noise.
- **Default Theme Policy**: Global application theme defaults to bright `light` mode across all browsers (`defaultTheme="light"`, `enableSystem={false}`), avoiding unintended dark-mode browser overrides while preserving manual theme switching where enabled.

