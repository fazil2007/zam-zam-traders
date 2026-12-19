# Zam Zam Traders V7 — Customer Management

## What's included
- Admin-only `GET /api/customers` endpoint, derived from existing `orders` rows.
- Customer directory at `/admin/customers`, with search, summary metrics, order history and CSV export.
- Admin dashboard quick action linking to Customer Management.
- No new database table or migration. Existing orders remain the source of truth.

## Apply
1. Back up your current project.
2. Copy the V7 project files over your current project, or use this V7 folder as the new working copy.
3. Preserve your private `backend/.env`; do not replace it with `.env.example`.
4. Run `npm install` in `backend` and `frontend` if dependencies are not already installed.
5. Restart backend and frontend.
6. Sign in as admin and open `/admin/customers` or use the dashboard's Manage customers quick action.

## Data scope and limitations
The current `orders` table contains customer name, phone, delivery address and order totals. This version builds a read-only customer directory from those order records. It does not invent or collect email addresses, GSTINs, customer credit balances or payment history, because those fields are not present in the existing schema. Cancelled orders are excluded from active order counts and customer spend. A customer is grouped by phone number.

No schema migration is required. This feature is protected by the existing admin authentication middleware.

## Validation
Backend JavaScript syntax was checked with `node --check`. Run the frontend build locally with `npm run build` in `frontend` and verify against your TiDB data before deploying to Vercel/Render.
