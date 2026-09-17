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
from `local_products`. Optional `id`, `track` (`B2B_WHOLESALE` or `B2C_RETAIL`), `category`, and `search`
parameters filter database records. Category filtering supports compound categories (splitting on `&`, `/`, and `,` delimiters) to match both broad category classifications and specific database labels. Responses include `isLatest` to support latest product curation. Authenticated mutations persist exclusively
to PostgreSQL.

`POST /api/company/local-products` accepts an `images` array containing up to
eight valid image URLs. The first URL is also stored as the primary `image`
used by catalog cards. Invalid URLs or more than eight entries return HTTP 400.
`PATCH /api/company/local-products` applies the same validation when replacing
an existing Local B2B gallery.

`PATCH /api/admin/local-products` uses the same normalized moderation statuses
and can update the local marketplace track as well as `isLatest`. Invalid payloads return HTTP 400
with validation details.

Admin list requests send `status=ALL` when moderators select "All", because an
omitted status intentionally defaults public reads to approved products only.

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

African marketplace product detail galleries contain only images stored for the
product. Because the current `africa_products` model stores one primary image,
the detail page shows one gallery thumbnail and does not append simulated or
shared fallback thumbnails.

Across African, International B2B, Local, and Global marketplace lists, the
product image is a direct navigation target for the corresponding product
detail route. This applies to compact mobile carousels as well as catalog grids.

## Marketplace imports

- `GET /api/marketplace/local/sync` reads approved products from `local_products`,
  serializes legacy numeric IDs safely, and exposes normalized `location`,
  `verifiedSeller`, and `postedBy` compatibility fields. Location filters match
  city, district, or region; text search matches the stored seller-company and
  location fields.
  - Supports `track=B2C_RETAIL` (or `retail`) to strictly filter consumer classifieds and retail products, excluding any wholesale items.
  - Supports `track=B2B_WHOLESALE` (or `wholesale`) to strictly filter domestic Ethiopian bulk B2B and factory wholesale products.
  - Defaults to all approved local listings when `track` is omitted.
- `POST /api/marketplace/local/sync` requires authentication outside
  development, validates query parameters, imports newly discovered listings,
  and inserts them into `local_products`.
- `GET /api/marketplace/africa/sync` reads approved products from
  `africa_products`.

If PostgreSQL is unavailable, these endpoints return an error instead of
serving or modifying JSON files.
# Admin product editing and assignment

Authenticated platform administrators can update B2B and Local product content through the existing admin product `PATCH` endpoints. Editable fields include identity, description, category, price, logistics, contact details, image, moderation state, and the public company assignment.

`companyId` assigns the public **Posted by** company. The API verifies that an International B2B product is assigned only to an International B2B company and a Local product only to a Local company. Passing `null` removes the public company assignment. This operation does not rewrite the original product `userId`, preserving who originally created the record for audit history.

## International B2B marketplace categories

`GET /api/admin/products` accepts `marketCategory` using one of the canonical
International B2B marketplace category names. The server resolves legacy
numeric category schemes from stored product facts, selects every matching
approved database record, and only then applies cursor pagination.

With `includeCategoryCounts=true`, the response also includes
`categoryCounts` and `categoryTotal`. These totals cover the complete approved
B2B product table rather than only the returned page. Unknown marketplace
category names return `400`.

The full International B2B Products directory uses the detailed supplier
taxonomy (Coffee, Oilseeds, Pulses, Spices, Cereals, Leather, Textiles,
Horticulture, Minerals, Machinery, Food, Chemicals, Construction, Energy, and
Other). Category buttons with no matching database listing are omitted. The
landing page may still group these into broader discovery categories, but both
views resolve from the same stored product facts.

Equipment terms in a product title take precedence over the commodity being
processed. For example, a coffee roasting machine is classified as Machinery
& Equipment rather than Coffee.

The canonical International B2B category ID `10` is used as a Machinery &
Equipment fallback so components such as silos, filters, control cabinets, and
destoners remain in the administrator-selected category. Descriptive product
facts take priority because some older imports reused ID `10` for food products.

The marketplace imports the same canonical 15-category catalog used by supplier
posting and admin product editing. Recognizable product facts correct known
legacy ID conflicts; otherwise, the category explicitly stored by the posting
or admin workflow is authoritative.
