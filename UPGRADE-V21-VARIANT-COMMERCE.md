# Zam Zam Traders V21 – Variant-aware checkout & inventory

V21 builds on V20 and makes the catalogue variants operational in checkout, order history and stock management.

## What's new

- Product detail pages require customers to choose a configured size/model before adding a variant-based product to the cart.
- Each variant displays its own selling price and available quantity.
- Cart identity now includes both product ID and variant ID, so two sizes of the same product remain separate lines.
- Checkout submits the selected `variant_id`; the server ignores browser-supplied prices and loads the authoritative variant price from TiDB.
- Checkout locks the selected inventory rows, validates availability, saves the variant on `order_items`, deducts the matching variant/base stock and commits the order atomically.
- Admin order details and customer order tracking show the selected variant.
- Cancelling an order restores stock to the correct variant inventory or base product inventory.
- Admin → Variant inventory lets administrators set stock and reorder levels for every model/size.
- Variants used in historical orders cannot be deleted; mark them unavailable instead to preserve order history.

## Database migration – required before starting V21

1. Back up the existing `zamzamtraders` database.
2. Open TiDB Cloud → SQL Editor and select `zamzamtraders`.
3. Run `database/migrations/006_variant_aware_orders_inventory.sql`.
4. Confirm `product_variant_inventory` exists and `order_items` has a nullable `variant_id` column.
5. Restart the backend and frontend.

The migration creates zero-stock inventory rows for existing variants. This is intentional: administrators must enter the real available quantity and reorder level in Admin → Variant inventory. No stock or pricing is invented. Existing order rows remain unchanged with `variant_id = NULL` and continue to use base product inventory.

## Admin workflow

1. Open Admin → Product gallery & variants and create/edit the sizes, grades or models you sell.
2. Open Admin → Variant inventory.
3. Enter the actual available quantity and reorder level for each variant, then save.
4. Confirm each variant has the correct selling price and unit in Product gallery & variants.
5. Test a customer checkout with one variant and verify its stock decreases. Cancel that test order from Admin → Orders and verify that the same variant stock is restored.

## Important compatibility notes

- Existing non-variant products continue to use the original `inventory` table and checkout flow.
- Variant-based items use `product_variant_inventory`; they do not consume the base product's inventory.
- The migration must be applied before deploying the V21 backend because order and product queries now read the new column/table.
- Existing variants receive zero stock until an administrator enters verified stock values.
- Online payment collection, delivery-charge calculation and live TiDB deployment are not part of this release.

## Validation performed in the packaging environment

- `node --check` passed for the modified backend route files.
- TypeScript's JSX transpiler parsed all frontend `.js` and `.jsx` files without syntax diagnostics.
- Live TiDB migration execution, browser checkout, and hosted deployment still need to be tested in the user's environment.
