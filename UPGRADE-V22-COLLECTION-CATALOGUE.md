# Zam Zam Traders V22 – Dynamic collections & category catalogue

## What changed

- Added a `collection_name` field to products so categories can be divided into useful collections such as Floor Tiles, Wall Tiles, Bathroom Tiles, Wooden Doors, Exterior Paint and TMT Bars.
- Customer catalogue now builds its collection filters from the actual products in the database. Adding a new collection through Admin makes it appear automatically; no frontend code change is needed.
- Product search includes collection names. Product cards and detail specifications display the collection.
- Admin Add Product and Manage Products can create or edit collection names, with common suggestions and support for custom names.
- Existing V21 variant functionality remains: brands/models can be separate products, while sizes/finishes/grades can be configured as variants with their own price and inventory.
- Existing products are preserved by the migration and receive an empty collection name until edited.

## Database migration – required before starting V22

1. Back up the `zamzamtraders` database.
2. In TiDB Cloud SQL Editor, select `zamzamtraders`.
3. Run `database/migrations/007_product_collections.sql`.
4. Restart the backend and frontend.

## Admin workflow

1. Open Admin → Add Product. Select a category, enter brand and a collection/subcategory, then save.
2. To add another model/brand, create another product under the same category and collection.
3. Open Admin → Product gallery & variants to add product images and size/model/finish variants.
4. Set variant prices in Product gallery & variants and actual variant stock in Admin → Variant inventory.
5. To change a collection, open Admin → Manage Products and edit its Collection / Subcategory field.

## Suggested collection taxonomy

- Cement: OPC Cement, PPC Cement, PSC Cement.
- Steel: TMT Bars, Binding Wire, Structural Steel. Use variants for 8 mm, 10 mm, 12 mm, 16 mm and 20 mm bars where the pricing model is appropriate.
- Tiles: Floor Tiles, Wall Tiles, Bathroom Tiles, Kitchen Tiles, Outdoor Tiles, Parking Tiles.
- Doors: Wooden Doors, Flush Doors, PVC Doors, WPC Doors, Steel Doors, Main Doors.
- Paints: Interior Paint, Exterior Paint, Primer, Enamel, Texture Paint.
- Electrical: Wires & Cables, Switches & Sockets, Lights, MCB & Distribution.
- Hardware: Nails, Hinges, Locks, Handles, Fasteners, Wall Putty.
- Plumbing: PVC Pipes, UPVC Pipes, CPVC Pipes, Fittings, Taps & Faucets.

Only enter prices and stock that have been confirmed by the business. The suggested names are taxonomy suggestions, not newly created inventory.

## Validation

Packaging checks include backend JavaScript syntax and frontend production build. Live TiDB migration execution, admin login, product creation, and browser checkout must still be verified in the deployed environment.
