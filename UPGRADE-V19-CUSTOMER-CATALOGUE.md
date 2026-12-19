# Zam Zam Traders V19 – Customer Catalogue Navigation

V19 builds on the supplied V18 project.

## Included

- The public products API now returns each product's gallery images and configured variants alongside the existing product and stock fields. It reads the V18 `product_images` and `product_variants` tables.
- The Products page supports category filtering and, after a category is selected, brand and configured size/model filters. This supports brand discovery for categories such as Cement and size discovery for Steel/TMT products when those values have been entered in Admin.
- Product detail pages show the configured image gallery and a list of variant/model values with their configured price, unit and availability.
- Existing product cards, cart, quotation, order, payment and admin routes are retained.

## Database

No new migration is introduced by V19. The existing V18 migration must already have been applied to the `zamzamtraders` database:

`database/migrations/004_product_gallery_variants.sql`

This creates `product_images` and `product_variants`. If it has not been run, apply it once in TiDB SQL Editor before starting V19.

## Admin workflow

Use the existing Admin Product Gallery & Variants page to add image URLs and variant records to products. The configured variant values then appear on the public product detail page and in the catalogue's size/model filter.

For the requested TMT sizes, add variant records to the TMT product with values such as `8 mm`, `10 mm`, `12 mm`, `16 mm`, `20 mm`, `25 mm` and `32 mm`. The exact variants shown are driven by the records you add; the app does not fabricate inventory or prices.

## Important scope note

This version exposes and displays the V18 variants in customer browsing. Variant-specific cart/order-line persistence and server-side variant price/stock validation are not included in this release; checkout continues to validate and price the base product as before. Do not treat a displayed variant price as a confirmed variant checkout price until that follow-up is implemented.

## Local setup

1. Extract the ZIP into a new folder.
2. Copy the existing `backend/.env` into the new `backend` folder (do not share it publicly).
3. Ensure V18 migration 004 has been applied to TiDB.
4. Run `npm install` in `backend` and `frontend` if dependencies are not installed.
5. Start the backend and frontend using the existing package scripts.

## Validation

Backend JavaScript syntax was checked with `node --check`. The frontend production build and live TiDB/API integration were not run in this environment because dependencies and the user's database credentials are not present.
