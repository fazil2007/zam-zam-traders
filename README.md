# Zam Zam Traders · V25

The React storefront and Express API manage building materials, product variants, stock, quotations, orders, invoice snapshots and receipts. The admin dashboard links to business analytics and financial reports with CSV and print/PDF exports.

## Database setup

Select your target TiDB database in your SQL client before running any script. Back up existing data before upgrades.

- **Existing store** — Apply [008_complete_feature_schema.sql](database/migrations/008_complete_feature_schema.sql) if the consolidated schema is missing. It adds the feature tables and columns and creates missing variant inventory rows at zero. Check actual stock and prices in Admin before taking orders.
- **New database** — Run [000_base_schema.sql](database/migrations/000_base_schema.sql) followed by [008_complete_feature_schema.sql](database/migrations/008_complete_feature_schema.sql). The base script creates empty tables. Add your categories before creating products. For example, `INSERT INTO categories (category_name) VALUES ('Cement');`
- Files 001 through 007 and the older upgrade notes document earlier releases. Use the two paths above for V25. There is no need to run the earlier migrations in sequence.

## Run locally

Use Node.js 24 and npm. In a VS Code terminal, install the backend packages and copy the configuration template.

```sh
cd backend
npm ci
cp .env.example .env
```

Set the database variables and `JWT_SECRET` in `backend/.env`. Generate a unique secret locally with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`. The API uses verified TLS for TiDB. If a custom CA is required, configure `NODE_EXTRA_CA_CERTS` with its local path before starting Node. Keep credentials, private certificates and backups outside Git.

For a new database, create your first administrator once with `node createAdmin.js`. Run `npm start`. The API defaults to port 5000. Check `/health/live` for the server and `/health/ready` for database connectivity.

Open a second VS Code terminal at the repository root.

```sh
cd frontend
npm ci
cp .env.example .env
npm run dev
```

Open [the local storefront](http://localhost:5173) or [admin login](http://localhost:5173/admin/login). In Windows Command Prompt, use `copy .env.example .env` in place of `cp`. Leave existing private configuration files in place when upgrading.

## Main pages

| Area | Routes |
| --- | --- |
| Shopping | `/products`, `/products/:id`, `/wishlist`, `/compare`, `/cart`, `/checkout` |
| Customers | `/quotation`, `/orders`, `/order-confirmation` |
| Administration | `/admin`, `/admin/products`, `/admin/manage-products`, `/admin/product-media` |
| Stock | `/admin/inventory`, `/admin/variant-inventory` |
| Sales | `/admin/orders`, `/admin/customers`, `/admin/quotations` |
| Finance | `/admin/billing`, `/admin/payments`, `/admin/reports` |
| Analytics and marketing | `/admin/analytics`, `/admin/social-ai`, `/admin/social-ai/post-generator` |

Order totals exclude cancellations. Collections use receipt dates, including receipts for older orders. Outstanding balances use all recorded receipts against orders created during the chosen period. Inventory indicators show current base stock. Variant stock has its own page. Payments are entered by an administrator. Profit requires cost and expense data that this schema does not store.

## Verification

Run `npm test` in each of `backend` and `frontend`. Run `npm run lint` and `npm run build` in `frontend`. See [V25-VALIDATION-REPORT.md](V25-VALIDATION-REPORT.md) for the opt-in database tests and browser checks.

## Hosting

Use `backend` as the API service root with `npm ci` and `npm start`. Provide the private environment variables on the server. Set `CORS_ORIGINS` to the exact frontend origins, separated by commas, and set `TRUST_PROXY=true` only behind one trusted proxy. Rate limiting is per API instance.

Use `frontend` as the Vercel project root with `npm run build` and `dist` as the output directory. Set `VITE_API_URL` to the deployed API origin without a trailing slash or `/api`. The included rewrite supports direct navigation to client routes. Check the staging database, admin access, receipt totals and inventory before production rollout.
