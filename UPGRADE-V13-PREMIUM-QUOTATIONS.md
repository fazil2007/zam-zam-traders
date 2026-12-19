# Zam Zam Traders V13 — Premium Quotations

## What's included
- Refined premium quotation page styling: forest green, ivory and champagne-gold palette.
- Responsive customer details and product selection panels.
- Existing live product catalogue integration and quantity-based estimate calculation retained.
- Existing quotation submission API (`POST /api/quotations`) retained; the backend recalculates item prices from TiDB before saving.
- Saved quotation reference and status feedback retained.
- WhatsApp sharing and print-to-PDF quotation document retained.
- Existing admin quotation workflow and database schema are unchanged.

## Run locally
1. Extract this project into a new folder.
2. Copy your current private `backend/.env` into the extracted `backend` folder. Never upload or commit it.
3. Backend terminal: `cd backend`, `npm install`, `npm start`.
4. Frontend terminal: `cd frontend`, `npm install`, `npm run dev`.
5. Open `http://localhost:5173/quotation` (use the Vite URL shown in your terminal if its port differs).

## Safety and verification
- No database migration is required.
- No existing quotation, order, payment, customer or invoice records are changed.
- Prices shown before submission are estimates; the backend remains authoritative when saving the request.
- The quotation is not a tax invoice. Final prices, taxes, delivery charges and stock must be confirmed by the shop.
- Run `npm run build` in `frontend` locally before deployment. This package has not been verified against your live Render/TiDB/Vercel accounts.
