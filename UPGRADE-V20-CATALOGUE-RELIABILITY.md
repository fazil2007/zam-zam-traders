# Zam Zam Traders V20 – Catalogue Reliability & Admin Presets

V20 is built from V19 Customer Catalogue and preserves the existing storefront, admin routes, customer records, orders, payments, quotations and reporting modules.

## Fix for the TiDB issue shown in the screenshot

The V19 backend attempted to query `product_images` on every catalogue request. Your TiDB screenshot showed that `product_variants` exists but `product_images` does not. This caused repeated `Table 'zamzamtraders.product_images' doesn't exist` errors.

V20 includes `database/migrations/005_repair_product_gallery.sql`. It uses `CREATE TABLE IF NOT EXISTS` for both gallery and variants tables, so it repairs the missing gallery table while preserving existing variant records. It does not delete or recreate existing data.

The public products API also degrades gracefully: if the optional gallery table is not yet available, it still returns products and any available variants rather than failing the entire catalogue. Admin gallery operations still require the migration and show an actionable error until it is applied.

## Admin catalogue improvement

The Product Gallery & Variants manager now includes quick TMT diameter presets for 8 mm, 10 mm, 12 mm, 16 mm and 20 mm. Admin must enter the actual selling price and confirm the unit before saving. No prices, stock levels or product models are fabricated.

## Apply the database repair

1. Back up the `zamzamtraders` database.
2. Open TiDB Cloud → SQL Editor and select `zamzamtraders`.
3. Open and run `database/migrations/005_repair_product_gallery.sql` once.
4. Restart the backend and refresh `/products`.
5. Open Admin → Product gallery & variants, select the relevant TMT product, add the required sizes and actual prices, and add hosted HTTPS image URLs.

## Important scope

V20 repairs the missing gallery table and improves the admin variant-entry workflow. Variant-specific checkout/order-line persistence and per-variant inventory are not included; checkout continues to use the existing base-product pricing and inventory validation. Do not treat variant prices as checkout prices until that separate order schema and workflow is implemented.

## Validation

Backend syntax checks and frontend production build should be run after dependencies are installed. Live TiDB migration execution and production deployment are not performed by this ZIP; they require access to your TiDB account and hosting environment.
