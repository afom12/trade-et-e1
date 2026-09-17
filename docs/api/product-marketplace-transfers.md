# Product marketplace transfers API

`GET /api/admin/product-transfers` returns the 100 most recent transfer audit records. `POST /api/admin/product-transfers` performs a product Move or Copy. Both operations require an authenticated administrator.

The POST body contains `mode` (`MOVE` or `COPY`), `sourceMarketplace`, `sourceProductId`, `destinationMarketplace`, and optional destination `overrides`. Marketplace values are `INTERNATIONAL_B2B`, `LOCAL_B2B`, `LOCAL_B2C`, and `AFRICA`.

The server validates the request and all destination-required data. A successful cross-marketplace operation creates an approved destination listing and an audit record in one database transaction. Move also archives the source in that transaction; Copy leaves the source unchanged. A Local B2C-to-Local B2B Move, or the reverse, updates the track on the existing local listing so its ID, URL, saves, and leads remain intact.

No transfer path deletes a product. If destination creation or audit recording fails, the whole transaction rolls back.
