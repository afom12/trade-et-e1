# Package marketplace sections

`NewPkgMarketplace` stores named package-manager sections. ERD: one
`NewPkgMarketplace` has many `NewPkgPlan` records through optional
`catalogMarketplaceId`. The foreign key restricts deletion of referenced sections.
Existing plans have a null section and keep their current standard grouping.
Section membership is separate from subscription marketplace coverage.

Migration `20260929120000_package_marketplace_sections` adds a table, a nullable
column, indexes, and a foreign key. SQL reviewed: no destructive statements.
Expected data impact: existing plan rows receive null section membership; no
records or subscription snapshots are removed or rewritten. Apply through the
normal migration deployment using `DIRECT_URL` before serving the updated app.
