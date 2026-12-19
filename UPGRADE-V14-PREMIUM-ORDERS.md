# Zam Zam Traders V14 — Premium Orders Page

## Included
- Redesigned customer order lookup page with responsive premium styling.
- Preserves the existing `/api/orders/track` request contract (order ID + checkout phone).
- Adds clearer order progress, cancellation state, order item summary, print action, and track-another-order action.
- Uses existing order data; no database migration or schema changes.

## Run locally
1. Keep your current `backend/.env` private and copy it into this project's `backend/` folder.
2. Install dependencies in `backend` and `frontend` if needed.
3. Start backend with `npm start` from `backend`.
4. Start frontend with `npm run dev` from `frontend`.
5. Open `http://localhost:5173/orders`.

## Notes
- This is a customer order lookup, not an authenticated order-history portal. It requires both order ID and checkout phone as before.
- Status timeline reflects the statuses returned by the existing backend. No status updates are made by this page.
- No production build or live TiDB integration test is claimed; verify in your local environment before deployment.
