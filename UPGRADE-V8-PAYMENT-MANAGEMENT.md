# Zam Zam Traders V8 — Payment Management

## Included
- Admin payment tracking page at `/admin/payments`.
- Order-wise unpaid, partially paid and paid status derived from receipts.
- Record full or partial receipts using Cash, UPI, Bank transfer, Card, Cheque or Other.
- Optional transaction reference and notes.
- Prevents receipts against cancelled orders and rejects amounts above the outstanding order balance.
- Payment summary and recent receipt history.
- Admin-protected API endpoints under `/api/payments`.
- Dashboard quick action for Payment tracking.

## Required TiDB migration
This version adds one table and does not modify or replace existing tables. Before starting V8, open TiDB Cloud SQL Editor, select the existing `zamzamtraders` database, and execute the complete file:

`database/migrations/002_create_payment_records.sql`

The `payment_records` table stores each receipt separately and links it to an existing order. Existing orders are not automatically marked paid; payment status is calculated from the recorded receipts. No historic payments are assumed or backfilled.

## Run locally
1. Extract this ZIP into a new folder.
2. Copy your own `backend/.env` into the new `backend` folder. Never share or commit it.
3. Run `npm install` in `backend` and `frontend` if dependencies are not already installed.
4. Start backend with `npm start` from `backend`.
5. Start frontend with `npm run dev` from `frontend`.
6. Sign in as admin and open `/admin/payments` or use the Admin Dashboard quick action.

## Notes
- This is a manual receipt ledger, not a payment gateway. It does not charge cards or initiate UPI transfers.
- Verify each receipt against cash, UPI or bank statements.
- Outstanding is calculated as order total minus recorded receipts. Cancelled orders are excluded.
- Test with a small/known order before recording live receipts. Keep a database backup before applying any migration.
- The app's existing database connection and authentication pattern are retained.
