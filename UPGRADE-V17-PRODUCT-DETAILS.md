# V17 – Premium Product Details

## What's new
- Reworked product detail page with premium responsive layout.
- Product image gallery supports a single `image_url` or optional `gallery_images` / `images` array (or JSON/comma-separated string).
- Optional size/variant selector reads existing `variants`, `available_sizes`, or `sizes` fields when supplied by the product API.
- Description and specifications tabs show available product data without inventing missing specifications.
- Related products are selected from the existing products API by matching category.
- Quantity controls, stock validation, add-to-cart feedback and WhatsApp enquiry are retained.

## Routes and data
- Existing `/products/:id` route is retained.
- No database migration is required.
- No existing products, orders, quotations, invoices, payments or customer records are modified.
- Gallery and variant UI only displays fields returned by the existing products API. To manage multiple images or variants, those fields must be populated by your current admin/API; this version does not add new database columns or an upload service.

## Install
1. Extract this ZIP into a separate folder.
2. Copy your current `backend/.env` into the new `backend` folder. Never share or commit it.
3. In separate terminals, run `npm install` then `npm run dev` in `frontend`; run `npm install` then `npm start` in `backend`.
4. Open a product from `/products` to test its detail page.

## Verification
The changed JSX/CSS and route imports were reviewed. A full production build and live TiDB test have not been completed in this environment. Run `npm run build` in `frontend` and test with your local backend before deployment.
