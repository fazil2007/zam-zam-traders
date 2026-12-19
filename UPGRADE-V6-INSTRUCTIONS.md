# Zam Zam Traders V6 — Persistent invoice history

This upgrade adds authenticated invoice APIs and a TiDB migration. It does not modify or replace the existing seven shop tables.

## 1. Apply the database migration first

In TiDB Cloud SQL Editor, select the existing `zamzamtraders` database and run the contents of:

`database/migrations/001_create_invoices.sql`

This creates one additional `invoices` table. It stores a point-in-time JSON snapshot of supplier, customer, line-item and tax details. It has unique constraints on both `order_id` and `invoice_number`, so one order cannot accidentally receive multiple invoice records.

Do not run the original full backup against your live database. This migration is additive only.

## 2. Update your local project

Use this V6 folder as your working project, or copy the changed files into your current project:

- `backend/server.js`
- `backend/routes/invoices.js` (new)
- `frontend/src/pages/AdminBilling.jsx`
- `frontend/src/index.css`
- `database/migrations/001_create_invoices.sql`

Keep your real `backend/.env` private and copy it into the V6 backend folder locally. It is not included in this ZIP.

## 3. Install and run

Backend terminal:

```powershell
cd backend
npm install
npm start
```

Frontend terminal:

```powershell
cd frontend
npm install
npm run dev
```

## 4. Test safely

1. Sign in as admin.
2. Open `/admin/billing`.
3. Select an order that has not been invoiced.
4. Complete verified supplier, place-of-supply, HSN and GST rate details.
5. Click **Save & Print GST invoice**.
6. Confirm the invoice appears in Invoice History.
7. Refresh the page and confirm it remains in history.
8. The same order is marked **Invoiced** and cannot create a second invoice.

Use a test order first. Confirm tax rates, HSN/SAC, place of supply and statutory invoice particulars with your GST professional before issuing a real invoice.

## 5. Deployment

Before deploying the backend to Render, apply the migration to the production TiDB database. Then deploy the backend and frontend updates. Do not upload `.env` to Git or include credentials in Vercel frontend variables.

## Verification note

The new backend route and server entry point pass Node.js syntax checks. A full frontend production build and live TiDB integration test have not been run in this environment.
