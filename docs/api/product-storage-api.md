# Product Storage APIs

All product endpoints use Neon PostgreSQL through Prisma. Repository JSON files
are not runtime fallbacks.

## B2B products

`GET /api/admin/products?status=Approved&limit=30` returns approved B2B products
from `b2b_products`. An optional `id` selects one product. Authenticated create,
update, and delete requests persist exclusively to that table.
List responses preserve each stored row, including legacy import rows with the
same name, quality, or supplier email.
The public B2B catalog accepts `search` or `q`; either value filters by product
name, description, quality, origin/location, destination, contact/email, and
linked supplier company/user names.

`PATCH /api/admin/products` validates the product ID and update fields. Status
values are case-insensitive (`Approved`, `Pending`, `Rejected`, or their
uppercase equivalents). B2B updates may also set `isFeatured`.

## Local products

`GET /api/admin/local-products?status=Approved` returns approved local products
from `local_products`. Optional `id`, `track`, `category`, and `search`
parameters filter database records. Authenticated mutations persist exclusively
to PostgreSQL.

`PATCH /api/admin/local-products` uses the same normalized moderation statuses
and can update the local marketplace track. Invalid payloads return HTTP 400
with validation details.

Admin list requests send `status=ALL` when moderators select "All", because an
omitted status intentionally defaults public reads to approved products only.

## Pagination and search

Public product feeds use cursor pagination. The default page size is 30 and the
maximum accepted page size is 40.

```text
GET /api/marketplace/local/sync?limit=30
GET /api/marketplace/local/sync?limit=30&cursor=<nextCursor>
GET /api/marketplace/local/sync?search=iphone&category=Electronics&limit=30
GET /api/admin/products?status=Approved&q=coffee&limit=30
```

Each response includes:

```json
{
  "pagination": {
    "limit": 30,
    "hasMore": true,
    "nextCursor": "..."
  }
}
```

Search, category, city/district, and country filters execute in PostgreSQL.
Listing queries select only the columns required by product cards. Detail pages
use `id` and return exactly one product.

## Marketplace imports

- `GET /api/marketplace/local/sync` reads approved local products from
  `local_products`.
- `POST /api/marketplace/local/sync` requires authentication outside
  development, validates query parameters, imports newly discovered listings,
  and inserts them into `local_products`.
- `GET /api/marketplace/africa/sync` reads approved products from
  `africa_products`.
- `POST /api/marketplace/africa/sync` requires authentication outside
  development, validates query parameters, and inserts newly discovered
  products into `africa_products`.

If PostgreSQL is unavailable, these endpoints return an error instead of
serving or modifying JSON files.
