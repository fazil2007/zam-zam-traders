# Zam Zam Traders — Premium Upgrade V4

This package builds on the V3 premium storefront and the Admin Dashboard upgrade.

## Included
- Premium business dashboard with live database-backed summary, sales chart, low-stock panel, best sellers and quick actions.
- Inventory page CSV export for the currently filtered inventory list.
- Inventory result count and refined stock-register presentation.
- Sales analytics period selector: 7, 30 or 90 days.
- Backend daily-sales endpoint validates the requested period against an allowlist (7/30/90 days); default remains 7 days.
- Existing React, Express, MySQL2/TiDB routes, table structure and deployment setup are retained.

## Important
- No database tables are created, altered or dropped by this upgrade.
- Keep your local `backend/.env` file and do not replace it with `.env.example`.
- Do not commit `.env` or share credentials. Rotate any credentials previously exposed in screenshots or archives.
- Before deployment, test locally with your existing TiDB database and admin account.

## Apply
Extract this package to a NEW folder and test it first. Preserve your current working project as a backup. Copy your local `backend/.env` into the new `backend` folder (do not upload it anywhere).

Frontend: `cd frontend && npm install && npm run dev`
Backend: `cd backend && npm install && npm start`

## Billing workspace (December 2026)
- Added protected `/admin/billing` workspace and a dashboard quick action.
- Loads existing non-cancelled orders and order line details through the existing authenticated order APIs.
- Provides a browser-local supplier profile form for legal name, GSTIN, registered address, state/state code and optional contact/payment details. No supplier details are invented.
- Requires user-entered HSN/SAC and item GST rate before enabling print; supports price-inclusive or price-exclusive tax calculation and intra-state CGST/SGST vs inter-state IGST split based on the entered state codes.
- Provides print / Save as PDF using the browser print dialog; no extra PDF dependency or database migration is introduced.
- Invoice number is a deterministic reference derived from financial year and order ID. This version does not persist an independent invoice record, invoice sequence, payment status, or audit trail in TiDB.
- Supplier profile is stored in localStorage on the current browser only. Configure it separately on each admin device. Verify all supplier/customer details, HSN/SAC, applicable rates, place of supply and statutory invoice requirements with your GST/accounting professional before issuing.
- Build syntax was checked for the new JSX files using the installed TypeScript JSX parser. A full Vite production build could not be run here because dependency installation timed out.

## V20 – Catalogue reliability repair
- Added `database/migrations/005_repair_product_gallery.sql` to create the missing `product_images` table safely while preserving existing variants.
- Public product listing now remains available when the optional gallery table has not yet been migrated; gallery admin actions still require the migration.
- Added TMT quick-entry presets for 8 mm, 10 mm, 12 mm, 16 mm and 20 mm. Admin must supply verified prices and units.
- Variant-specific checkout and per-variant inventory remain a separate follow-up; checkout still validates the base product.

## V21 – Variant-aware checkout & inventory (December 2026)
- Added variant-specific stock records and order-line variant snapshots.
- Checkout now uses server-side variant prices and stock, with transaction locking and rollback.
- Cart keeps separate lines for different sizes/models of the same product.
- Added the Admin → Variant inventory screen for stock and reorder-level management.
- Order tracking and admin order details display variant selections; cancellation restores the matching stock record.
- Apply migration `database/migrations/006_variant_aware_orders_inventory.sql` before starting the V21 backend.


## V22 – Dynamic product collections
See `UPGRADE-V22-COLLECTION-CATALOGUE.md`. Apply migration `007_product_collections.sql` before starting the upgraded backend.


## V24 – Consolidated reliability and production-readiness release
- See `UPGRADE-V24-COMPLETE-RELEASE.md` for the complete installation, migration, environment and deployment checklist.
- Added shared catalogue/detail image fallbacks so the TMT Steel Bar 12mm detail page displays `/images/tmt-steel.jpg` when the database image field is blank.
- Added backend health checks, security headers, configurable CORS, request limits, route rate limits and stronger checkout validation.
- Protected the admin inventory endpoint and added consolidated additive migration `database/migrations/008_complete_feature_schema.sql`.
- Existing functionality and historical migrations are retained.
