# Zam Zam Traders V9 — Financial Reports

## Included
- Admin-only financial reports page at `/admin/reports`.
- Date-filtered order value, receipts collected, outstanding balances, daily order value, top-selling products and payment-method breakdown.
- CSV export and browser print / Save as PDF.
- Dashboard quick action for Financial Reports.

## Database
No migration is required. The report reads the existing `orders`, `order_items`, `products` and `payment_records` tables created by the earlier V8 payment-ledger migration.

## Important calculation definitions
- Order value: non-cancelled order totals for orders created in the selected period.
- Collected: receipts recorded during the selected period, regardless of the original order date.
- Outstanding: balance remaining on non-cancelled orders created during the selected period, subtracting all receipts against those orders.
- Profit is intentionally not calculated. The current schema has no verified product purchase-cost ledger or operating-expense records. Do not treat order value as profit.

## Run locally
1. Keep your existing `backend/.env` private and copy it into this project’s `backend` folder.
2. In `backend`, run `npm install` then `npm start`.
3. In `frontend`, run `npm install` then `npm run dev`.
4. Sign in as admin and open `/admin/reports`.

The backend route is protected by the existing admin JWT middleware. No existing tables or business records are modified.
