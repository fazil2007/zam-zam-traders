# Zam Zam Traders V23 — Product Detail Image Fix

## What changed
- Fixed the product detail and related-product image resolver.
- The products API always returns `gallery_images` as an array. When that array was empty, the previous nullish-coalescing logic selected the empty array and ignored the existing `products.image_url` value.
- Product detail pages now use gallery images first and fall back to the product's existing primary `image_url` when no gallery images have been added.
- The base image is also included as a fallback alongside gallery images, without duplicate URLs.

## Database
No database migration is required.

## Run
1. Extract this ZIP.
2. Replace the existing project folder with this version (keep your `.env` file backed up).
3. Start backend: `cd backend` then `npm start`.
4. Start frontend in a second terminal: `cd frontend` then `npm run dev`.
5. Open a product detail page such as `/products/2`. The existing `/images/tmt-steel.jpg` product image should now appear.

## Variants and stock
The existing Admin → Product gallery & variants page remains the place to add TMT sizes (8 mm, 10 mm, 12 mm, 16 mm, 20 mm), each with its own confirmed price. Then use Admin → Variant inventory to set each size's stock. Prices and quantities are deliberately not fabricated by this upgrade.
