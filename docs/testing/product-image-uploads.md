# Product image upload regression checks

- `npx tsx --test unit/appwrite-storage.test.ts`: small-file transport, 10 MiB chunk ranges/IDs, incomplete/failed responses, configuration errors and browser error messages.
- `npx playwright test --config=playwright.image-upload.config.ts`: the actual Local and International B2B posting wizard in Chromium with isolated storage/product API responses. It verifies browse → drop → review → submission with retained URLs, International B2B cover-image submission, a failed upload and retry of the same file, and retaining completed photos after a later batch failure. This harness uses the already installed build tool, adapts Next navigation/image rendering, and requires no database or development server.

The same config also runs `tests/seller-workspace-components.spec.ts` (mocked session and APIs, no database). It checks that:
- Post Product offers all five marketplaces before any form, with **My packages** beside them. The panel shows posts remaining, the shared-allowance note, expiry, active/pending/expired packages, "Get a package" for a locked marketplace, and My Ads for Local Market;
- choosing a marketplace, from a card or from My packages, shows its content, highlights it and syncs `?tab=` (international, africa, global, local, retail); "Change marketplace" returns to the chooser;
- a used-up listing limit shows the archive / buy-more warning;
- `seller-packages:changed` triggers `router.refresh()` so counts reload after posting;
- **Seller Mode** sends an existing seller straight to `/mydashboard/seller` exactly once and clears a stale package cart;
- a user without a company still gets the market and plan journey.

If Playwright's bundled browser isn't installed, run `npx playwright install chromium` or use a config with `channel: "chrome"`.

For integrated UAT, sign in to Seller Workspace with posting capacity. Upload a JPEG/PNG/WebP on Images & Contact, confirm the preview, review and submit, then verify the image appears on the listing. Test a larger file through the API to verify chunking independently of client compression. Repeat with Local B2B multi-photo selection and International B2B's single cover photo. Confirm Continue stays disabled during upload and unsupported files show a useful message.
