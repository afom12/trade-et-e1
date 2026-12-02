# Global Market seller products

`GET /api/marketplace/global/seller-products` is public and read-only, and takes no input. It returns
`{ products }`: up to 12 APPROVED seller posts (`B2bProduct`), newest first, from companies
holding an ACTIVE, unexpired Package Manager subscription that covers `GLOBAL_MARKET`.

```json
{ "products": [
  { "id": "…", "title": "Washed Yirgacheffe coffee", "description": "…", "category": "Agriculture",
    "price": "USD 6.20/kg", "priceAmount": 6.2, "moq": "1 container", "image": "https://…",
    "seller": "Example Exporters", "country": "Ethiopia", "countryCode": "et", "flag": "🇪🇹",
    "href": "/marketplace/b2b/product/…" }
] }
```

- Response header: `Cache-Control: public, s-maxage=60, stale-while-revalidate=300`.
- Server cache: 60 s, tag `global-marketplace-seller-products`. Create, edit, archive, restore and
  delete in `/api/company/b2b-products` revalidate the tag, so package activation and expiry show
  within 60 s.
- On a server error it returns `500` with `{ "products": [] }`; the `/global` section then stays hidden.
