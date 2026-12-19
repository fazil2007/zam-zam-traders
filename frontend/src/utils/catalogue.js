export function inStock(item) {
  return Number(item.is_available ?? 1) === 1 && Number(item.stock_quantity) >= 1;
}

// Apply price, size and availability to the same option. Prefer an in-stock
// option when showing a starting price, but keep sold-out products searchable.
export function catalogueItem(product, { selectedSize = "", minPrice = "", maxPrice = "", availability = "all" } = {}) {
  const variants = product.variants || [];
  const matching = (variants.length ? variants : [product]).filter(option =>
    (!selectedSize || option.variant_value === selectedSize) &&
    (minPrice === "" || Number(option.price) >= Number(minPrice)) &&
    (maxPrice === "" || Number(option.price) <= Number(maxPrice))
  );
  if (!matching.length) return null;
  const available = Number(product.is_available ?? 1) === 1 ? matching.filter(inStock) : [];
  if (availability === "available" && !available.length) return null;
  if (availability === "unavailable" && available.length) return null;
  const options = available.length ? available : matching;
  const first = options.reduce((a, b) => Number(a.price) <= Number(b.price) ? a : b);
  return {
    ...product,
    price: Number(first.price), unit: first.unit || product.unit,
    stock_quantity: available.length ? Number(first.stock_quantity) : 0,
    reorder_level: first.reorder_level,
    startingPrice: options.length > 1 && options.some(v => Number(v.price) !== Number(first.price)),
    selection: variants.length && (selectedSize || minPrice || maxPrice) ? first.variant_id : null,
    selectionLabel: variants.length && (selectedSize || minPrice || maxPrice) ? first.variant_value : "",
  };
}
