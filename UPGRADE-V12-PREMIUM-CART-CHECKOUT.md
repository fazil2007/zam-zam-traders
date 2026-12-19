# Zam Zam Traders V12 — Premium Cart & Checkout

## Included
- Premium responsive cart layout with product imagery, brand, quantity controls, line totals and order summary.
- Continue shopping, remove item and clear cart actions.
- Checkout form with customer name, phone and delivery address validation.
- Clear explanation that online payment is not collected in this checkout; payment and delivery are confirmed by the business.
- Existing `POST /api/orders` contract is preserved. The backend remains the source of truth for current product prices and stock.
- Cart contents persist in the browser using `localStorage` and survive page refreshes.

## Install / run
1. Extract the ZIP.
2. Open `ZamZam-Traders/frontend` in a terminal and run `npm install` then `npm run dev`.
3. In another terminal, open `ZamZam-Traders/backend`, configure your existing `.env`, then run `npm install` and `npm start`.
4. Keep your existing TiDB database and environment variables. No database migration is required for V12.

## Important
- This version does not add a payment gateway or collect card/UPI credentials.
- The checkout sends product IDs and quantities only. The existing backend recalculates prices and verifies stock during order creation.
- The build was not executed in this environment because dependency installation timed out. Run `npm run build` locally before deployment.
