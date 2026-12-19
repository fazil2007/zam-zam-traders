# V11 – Premium Products Page

## What's included
- Premium catalogue hero and branded forest-green / ivory / champagne-gold styling.
- Responsive product grid using the existing ProductCard component.
- Search across product name, brand and category.
- Category filters populated dynamically from the existing product API response.
- Minimum and maximum price filters.
- Stock availability filters.
- Sorting by featured/default order, price ascending/descending, and name.
- Empty, loading, error and invalid-price-range states.
- Preserves existing product detail links, stock labels, product images, and API service.

## Files changed
- `frontend/src/pages/Products.jsx`
- `frontend/src/pages/Products.css` (new)

## Apply
1. Extract this ZIP into a new folder or make a backup of your current working folder.
2. Copy/merge the included `frontend/src/pages/Products.jsx` and `frontend/src/pages/Products.css` into your existing project, keeping the same paths.
3. Do not replace `.env` files or change database settings.
4. In `frontend`, run `npm install` if needed, then `npm run dev`.
5. Test `/products`, category links, search, price filters, stock filters, sorting, and product detail navigation.

This update does not require a database migration. A production build was not verified in the preparation environment because dependency installation did not complete within the available time.
