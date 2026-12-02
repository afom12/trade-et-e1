# Package Manager payment history and filters

Payment history is a separate tab immediately after Sales & revenue. Sales & revenue contains summaries, charts and request status totals. Payment history contains payment records, pagination and existing correction/void actions. Each tab starts with its own last-30-days date range and all packages/currencies.

Both views support inclusive UTC dates (1–366 days), marketplace, package and currency filters with Apply filters and Reset filters. Applying filters returns to page one. Reset restores the default range and clears package/currency. Reapplying the same filters refreshes results. Archived catalog plans remain selectable.

The Package dropdown is driven by Marketplace: it stays disabled ("Select a marketplace first") until a marketplace is chosen, then lists only packages covering that marketplace (including archived ones). Changing the marketplace clears the selected package. Choosing a marketplace with "All packages" filters reports and payments to subscriptions covering that marketplace. Reset clears marketplace too.

Loading performance: Package Manager keeps a per-session cache of admin GET responses. Revisiting a tab or filter renders cached data immediately and refreshes it in the background ("Updating…"); row actions stay disabled until fresh data arrives. Shortly after the page opens, the default views of the other tabs and the package filter list are prefetched, and Payment history prefetches the next page. Subscription search waits 300 ms after typing stops before querying.

Requests & subscriptions supports status and customer/email/payment-reference search. Filters combine, including effective expiration checks; changing them resets pagination. Reset clears search and selects all statuses. Existing archived package visibility is unchanged.
