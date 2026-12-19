import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { COMPARE_KEY, WISHLIST_KEY, readProductList, toggleProduct } from "../utils/productLists";
import { productImageCandidates } from "../utils/productImages";

export default function ProductCard({ product }) {
  const [wishlisted, setWishlisted] = useState(false);
  const [compared, setCompared] = useState(false);
  const [failedImages, setFailedImages] = useState([]);
  const id = product.id ?? product.product_id;
  const name = product.name ?? product.product_name;
  const imageUrl = productImageCandidates(product).find(url => !failedImages.includes(url)) || "";
  const detailUrl = `/products/${id}${product.selection ? "?variant=" + product.selection : ""}`;
  const savedProduct = { product_id: id, product_name: name, brand: product.brand || "", category_name: product.category_name || "", price: Number(product.price || 0), unit: product.unit || "unit", image_url: imageUrl, description: product.description || "", stock_quantity: product.stock_quantity ?? null };
  useEffect(() => {
    const sync = () => { setWishlisted(readProductList(WISHLIST_KEY).some(x => Number(x.product_id) === Number(id))); setCompared(readProductList(COMPARE_KEY).some(x => Number(x.product_id) === Number(id))); };
    sync(); window.addEventListener("zamzam-product-lists-updated", sync); window.addEventListener("storage", sync);
    return () => { window.removeEventListener("zamzam-product-lists-updated", sync); window.removeEventListener("storage", sync); };
  }, [id]);
  const stock = product.stock_quantity == null ? null : Number(product.stock_quantity);
  const reorder = product.reorder_level == null ? null : Number(product.reorder_level);
  const stockText = stock === null ? "Stock availability on request" : stock === 0 ? "Out of stock" : reorder !== null && stock <= reorder ? `Low stock · ${stock} left` : "In stock";
  return <article className="product-card v16-product-card">
    <div className="v16-card-actions">
      <button type="button" aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"} aria-pressed={wishlisted} className={wishlisted ? "v16-icon-action is-active" : "v16-icon-action"} onClick={() => toggleProduct(WISHLIST_KEY, savedProduct)}>{wishlisted ? "♥" : "♡"}</button>
      <button type="button" aria-label={compared ? "Remove from comparison" : "Add to comparison"} aria-pressed={compared} className={compared ? "v16-icon-action is-active" : "v16-icon-action"} onClick={() => { const list = readProductList(COMPARE_KEY); if (!compared && list.length >= 4) { window.alert("You can compare up to four products at a time."); return; } toggleProduct(COMPARE_KEY, savedProduct); }}>{compared ? "✓" : "⇄"}</button>
    </div>
    <Link to={detailUrl} className="product-card-image-link" aria-label={`View ${name}`}><div className="product-image-container">{imageUrl ? <img src={imageUrl} alt={name} className="product-image" onError={() => setFailedImages(list => [...list, imageUrl])} /> : <div className="product-image-placeholder">Product image coming soon</div>}</div></Link>
    <div className="product-card-content"><p className="product-brand">{product.brand || "Zam Zam Traders"}{product.collection_name ? ` · ${product.collection_name}` : ""}</p><h3 className="product-card-title">{name}{product.selectionLabel ? ` · ${product.selectionLabel}` : ""}</h3><span className={`v16-stock ${stock === 0 ? "is-out" : ""}`}>{stockText}</span><div className="product-card-price">{product.startingPrice ? "From " : ""}₹{Number(product.price || 0).toLocaleString("en-IN")}<span> / {product.unit || "unit"}</span></div><Link to={detailUrl} className="view-product-button">View Product →</Link></div>
  </article>;
}
