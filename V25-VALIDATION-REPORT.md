# V25 validation

The release was checked locally with Node.js 24, a production Vite build, Chromium and MariaDB 11.8 with `ONLY_FULL_GROUP_BY` and `STRICT_TRANS_TABLES` enabled. The tests used synthetic records in an isolated database. Live TiDB, production credentials, hosting and production records were outside these checks.

## Repeatable checks

- Both application directories install from their lockfiles with `npm ci`.
- In `frontend`, run `npm run lint`, `npm test` and `npm run build`. The tests cover report dates, spreadsheet-safe CSV fields, variant filtering and gallery fallbacks.
- In `backend`, run `npm test` for amount validation, calendar dates and independent rate limits. The database test is opt-in.
- For the integration test, create a fresh local MariaDB database named `zamzam_test`. Run migrations 000 and 008 in that database. Use a dedicated test user and set `DB_USER`, `DB_PASSWORD` and `DB_PORT` for that instance. Set `NODE_ENV=test`, `DB_HOST=127.0.0.1`, `DB_NAME=zamzam_test` and `RUN_DB_TESTS=1` in the test shell. Run `npm test` in `backend`. This mode uses a local loopback database connection. The test adds synthetic rows and expects an empty schema on each run.
- The integration test checks login, protected routes, product and variant creation, gallery changes, stock rollback, concurrent checkouts, double cancellation, order tracking, quotations, concurrent receipts, invoice duplicates and agreement between analytics and financial reports. It includes a payment against an older order and 7, 30 and 90-day dashboard ranges.

## Browser checks

With the production bundle and local API, the customer flow covered product selection, cart, checkout, confirmation and tracking. The admin flow covered the protected-page redirect, login, dashboard, inventory, variant editing, order and finance screens, marketing routes and sign-out. CSV downloads and printed PDF totals for analytics and financial reports were compared against the test database. Both reporting pages were checked for horizontal overflow at 390 pixels.

These checks cover the tested paths. They do not certify tax compliance, production deployment, every browser or every possible data set.
