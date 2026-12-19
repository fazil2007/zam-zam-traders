export const WISHLIST_KEY = "zamzam_wishlist_v1";
export const COMPARE_KEY = "zamzam_compare_v1";

export function readProductList(key) {
  try { const value = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(value) ? value : []; }
  catch { return []; }
}
export function writeProductList(key, items) {
  localStorage.setItem(key, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent("zamzam-product-lists-updated"));
}
export function toggleProduct(key, product) {
  const items = readProductList(key);
  const exists = items.some((item) => Number(item.product_id) === Number(product.product_id));
  const next = exists ? items.filter((item) => Number(item.product_id) !== Number(product.product_id)) : [...items, product];
  writeProductList(key, next); return !exists;
}
