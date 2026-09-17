# Product marketplace transfer architecture

Marketplace transfers bridge the three product stores: `b2b_products`, `local_products`, and `africa_products`. Because one relational foreign key cannot target all three tables, `product_marketplace_transfers` records source and destination as a marketplace enum plus product ID.

The migration is additive. It creates three enums, one audit table, and lookup indexes. It does not alter or remove existing product columns or records. Expected data impact is zero changed existing rows and a small amount of new storage per completed admin transfer.

Cross-marketplace mapping retains the product title, description, price, primary image, multiple-image collection when supported, contact information, seller identity snapshot, quantity/MOQ, and creator user where the destination model supports it. Model-specific required fields can be supplied as reviewed overrides in the admin dialog.

Move is implemented as create-destination, archive-source, and write-audit inside one transaction. Copy omits the archive step. Local track moves update the existing record and write an audit record in the same transaction.
