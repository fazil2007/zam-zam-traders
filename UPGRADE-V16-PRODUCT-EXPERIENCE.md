# V16 – Product Experience Upgrade

## New customer features
- Wishlist: save/remove products, persisted in this browser using localStorage.
- Product comparison: compare up to four products side-by-side (brand, price, unit, category, stock and description).
- Product cards now include wishlist and compare controls.
- Products page includes shortcuts to Wishlist and Compare.
- Navbar includes Wishlist and Compare links.
- Product images use the existing product `image_url` and existing image fallbacks. No invented product imagery or product variants are added.

## Routes
- `/wishlist`
- `/compare`

## Data and migration
- No database migration required.
- Wishlist and comparison lists are stored locally per browser/device. They are not shared across devices or customer accounts.
- Product details are read from the existing products API. The existing products, orders, quotations, invoices and payment tables are not changed.

## Install
1. Extract this project into a separate folder.
2. Copy your current `backend/.env` into the new `backend` folder (do not share or commit it).
3. In separate terminals, run `npm install` and `npm run dev` in `frontend`; run `npm install` and `npm start` in `backend`.
4. Open `/products`, add products to Wishlist or Compare, then visit the respective pages.

## Verification
Source changes were checked for route and import consistency. A full production build/live TiDB test has not been performed here; run `npm run build` in `frontend` and test with your local backend before deployment.
