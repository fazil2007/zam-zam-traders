# Zam Zam Traders V24 — Consolidated reliability and production-readiness release

V24 consolidates the V18–V23 product catalogue, gallery, variant commerce and collections work, then adds the final fixes listed below. Existing project routes and the current React/Vite + Express + TiDB architecture are retained.

## Included in this release

### Customer storefront
- Product detail pages now use the same curated local product-image fallbacks as catalogue cards. This fixes the TMT Steel Bar 12mm detail-page image when the database `image_url` is empty.
- Gallery images, database primary images and local curated fallbacks are tried in order. A broken image advances to the next candidate and ultimately shows a graceful placeholder.
- Product cards show a placeholder instead of leaving a blank image area after a failed image request.
- Variant stock that has not been configured is labelled clearly rather than being presented as available.
- Checkout line keys distinguish different variants of the same product.

### Backend reliability and security
- Added liveness and database-readiness endpoints: `/health/live` and `/health/ready`.
- Added security response headers, bounded JSON/form request sizes, configurable CORS allow-list and consistent JSON error responses.
- Added in-memory rate limits for admin login, order creation, order tracking and quotation submission.
- Admin inventory listing is now protected by the existing admin JWT middleware; public catalogue stock remains available through the products API.
- Checkout validates customer name, phone, address and cart line count on the server, and locks requested products in a stable order to reduce transaction deadlocks.
- Admin login rejects an absent or weak JWT secret (minimum 32 characters).

### Database
- Added `database/migrations/008_complete_feature_schema.sql`, an additive, re-runnable repair/consolidation migration for collections, product galleries, variants, variant inventory, variant order snapshots, quotation requests, invoice snapshots and payment records.
- Existing product, order, inventory, invoice and payment rows are not dropped or overwritten. New variant inventory rows start at zero stock; set actual stock in Admin after migration.

## Database upgrade

1. Export/backup the current `zamzamtraders` database first.
2. Open TiDB Cloud SQL Editor and select the `zamzamtraders` database.
3. Run the complete file `database/migrations/008_complete_feature_schema.sql`.
4. Confirm the query completes successfully. This migration uses `IF NOT EXISTS` and can be re-run if necessary.
5. Do not enter estimated prices or stock. Configure each real variant's price and quantity in Admin → Product gallery & variants and Admin → Variant inventory.

The earlier migrations 004–007 are retained for historical reference. For a database being upgraded directly to V24, migration 008 is the consolidated schema-repair step; do not run the old migrations again just for this release.

## Environment configuration

Backend `.env` (keep your real local file; never replace it with the example):

```env
DB_HOST=your_tidb_host
DB_USER=your_tidb_user
DB_PASSWORD=your_tidb_password
DB_NAME=zamzamtraders
DB_PORT=4000
PORT=5000
JWT_SECRET=use_a_random_secret_at_least_32_characters_long
CORS_ORIGINS=http://localhost:5173,https://your-shop.vercel.app
TRUST_PROXY=false
```

- Replace the example CORS origins with the exact production frontend origin(s), with no trailing slash.
- Set `TRUST_PROXY=true` only when the API is behind one trusted reverse proxy (for example, a configured Render proxy).
- V25 uses verified TLS with Node’s trust store. Configure `NODE_EXTRA_CA_CERTS` only if a private CA is needed.
- Frontend `VITE_API_URL` must be the backend base URL without a trailing slash.

## Install and run locally

Terminal 1:

```bash
cd backend
npm ci
npm start
```

Terminal 2:

```bash
cd frontend
npm ci
npm run dev
```

Production frontend check:

```bash
cd frontend
npm ci
npm run build
```

## Deployment checklist

- Apply migration 008 to the live TiDB database before deploying the V24 backend.
- Set `JWT_SECRET`, `CORS_ORIGINS`, database variables and `VITE_API_URL` in Render/Vercel environment settings.
- Deploy the backend, then verify `/health/live` and `/health/ready`.
- Deploy the frontend and test product catalogue, TMT detail image, product variants, cart, checkout, order tracking and admin login.
- Verify admin product/gallery/variant management, inventory, order cancellation/restoration, quotations, invoice snapshots, payment recording and financial reports.
- Configure real variant prices and stock; the migration intentionally initializes missing variant stock at zero.
- Rotate any database/API credentials that were previously exposed in screenshots, archives or shared files.

## Validation performed in this package

- ZIP integrity checked after packaging.
- All backend JavaScript files passed `node --check`.
- All frontend `.js` and `.jsx` files passed TypeScript's JSX transpile/parser check.
- A full Vite production build and live TiDB/checkout test could not be completed in this environment because the dependency installation did not finish. Run `npm ci && npm run build` locally or in CI before production deployment.

## Important operational notes

- Rate limiting is in-memory and applies per backend process. For a multi-instance deployment, use a shared rate-limit store (such as Redis) before relying on it as a global abuse-control layer.
- This project still uses its existing order-ID + phone-number customer tracking flow. Do not treat it as a full customer account system.
- The current checkout records order requests; it does not collect online payment.
- GST invoices and tax configuration must be checked by the business/accounting professional before issuance.
