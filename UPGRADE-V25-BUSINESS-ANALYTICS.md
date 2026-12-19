# Zam Zam Traders V25 — Business Analytics Upgrade

V25 expands the existing protected Admin → Analytics page into a date-filterable business intelligence workspace. The existing `/admin/analytics` route and React + Express + TiDB architecture are retained.

## Included

- KPI cards for order value, order count, average order value, collections, outstanding balance, customers, quotations and inventory alerts.
- Daily order-value trend for the selected date range.
- Order-status distribution, including cancelled orders for a complete status mix.
- Category sales performance and top-selling products.
- Payment receipt totals, receipt count, orders with receipts and payment-method breakdown.
- New and repeat-customer indicators based on distinct customer phone numbers.
- Low-stock and out-of-stock indicators based on the existing base-product `inventory` table.
- Date presets (7, 30 and 90 days), custom date range, refresh, CSV export and print/PDF export.
- Mobile-responsive dashboard layout.
- Explanatory notes to distinguish order value, receipts, outstanding balance and unavailable profit metrics.

## Data definitions and limitations

- Order value uses `orders.total_amount` for non-cancelled orders created within the selected period.
- Collected uses `payment_records.amount` where `received_at` falls within the selected period. It can include receipts against orders created earlier.
- Outstanding uses the remaining balance of non-cancelled orders created in the selected period, subtracting all receipts recorded against each of those orders.
- New customers are distinct phone numbers whose first non-cancelled order falls in the selected period.
- Category and product sales use recorded `order_items` quantities and line prices.
- Inventory indicators use the base-product `inventory` table. Variant inventory is not combined with base-product stock.
- Profit is intentionally not calculated because purchase costs and operating expenses are not recorded in the current schema.

## Database requirements

No new V25 database migration is required. The overview endpoint reads existing V24 tables: `orders`, `order_items`, `products`, `product_variants`, `categories`, `inventory`, `payment_records` and `quotations`. Apply the V24 migration 008 before deploying this analytics release if those feature tables are not already present.

## API

`GET /api/analytics/overview?from=YYYY-MM-DD&to=YYYY-MM-DD`

The endpoint is protected by the existing admin JWT middleware. If dates are omitted, it defaults to the last 30 calendar days. Invalid date ranges return HTTP 400. Existing analytics endpoints remain available for the admin home dashboard.

## Run and validate

Backend:

```bash
cd backend
npm ci
npm start
```

Frontend:

```bash
cd frontend
npm ci
npm run build
npm run dev
```

Sign in as an admin and open `/admin/analytics`. Verify the custom date filter, 7/30/90-day presets, charts, payment method details, stock alerts and CSV export against live database records. The release package does not include `.env` credentials and does not change or overwrite business data.
