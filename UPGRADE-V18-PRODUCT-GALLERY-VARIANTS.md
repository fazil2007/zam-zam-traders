# V18 – Product Gallery & Variant Manager

## What's included
- Admin-only product gallery manager at `/admin/product-media`.
- Add and remove hosted product image URLs with alt text; optionally set an image as the primary `products.image_url`.
- Add and remove model variants such as TMT bar sizes, tile dimensions, door sizes, colours and finishes, with separate price, unit and optional SKU.
- New migration: `database/migrations/004_product_gallery_variants.sql`.

## Setup
1. Back up the existing TiDB database.
2. Select the existing `zamzamtraders` database in TiDB SQL Editor.
3. Run `004_product_gallery_variants.sql` once.
4. Copy your existing private `backend/.env` into this project; do not commit or share it.
5. Install dependencies and run frontend/backend locally.
6. Sign in as admin and visit `http://localhost:5173/admin/product-media`.

Images are managed using public HTTPS image URLs (this version does not upload image files). Variants are stored separately and do not change existing product/order rows. Existing storefront product detail pages are not yet wired to render variant choices; this version provides admin data management APIs and interface, ready for the next customer-side integration pass.
