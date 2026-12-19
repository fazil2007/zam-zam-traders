import { catalogueItem, inStock } from "../utils/catalogue";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useCart } from "../context/useCart";
import { getProducts } from "../services/productService";
import { productImageCandidates } from "../utils/productImages";
import "./ProductDetails.css";

const whatsappContacts = [
  { name: "WhatsApp 1", number: "919944263946" },
  { name: "WhatsApp 2", number: "919500487920" },
];

function parseImages(product) {
  return productImageCandidates(product);
}

function ProductDetails() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const variant = params.get("variant");
  return <ProductView key={`${id}:${variant}`} id={id} initialVariant={variant} />;
}

function ProductView({ id, initialVariant }) {
  const { addToCart } = useCart();
  const [allProducts, setAllProducts] = useState([]);
  const [product, setProduct] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState("");
  const [activeTab, setActiveTab] = useState("description");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    let cancelled = false;
    getProducts().then((items) => {
      if (cancelled) return;
      setAllProducts(items);
      const found = items.find((item) => Number(item.product_id) === Number(id));
      if (!found) setError("Product not found.");
      setProduct(found || null);
      setActiveImage(0);
      setQuantity(1);
      const selected = found?.variants?.find(v => String(v.variant_id) === initialVariant && inStock(v));
      if (selected) setSelectedVariant(initialVariant);
    }).catch(() => {
      if (!cancelled) setError("Unable to load product details. Please try again.");
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id, initialVariant]);

  const images = useMemo(() => parseImages(product), [product]);
  const variants = product?.variants || [];
  const listing = product && catalogueItem(product);
  const needsSelection = variants.length > 0 && !selectedVariant;
  const related = allProducts.filter((item) =>
    Number(item.product_id) !== Number(id) &&
    ((product?.category_id && item.category_id === product.category_id) ||
      (product?.category_name && item.category_name === product.category_name))
  ).slice(0, 4).map(item => catalogueItem(item));

  const activeVariant = variants.find((variant) => String(variant.variant_id) === String(selectedVariant)) || null;
  const currentPrice = activeVariant ? Number(activeVariant.price) : Number(listing?.price || 0);
  const currentUnit = activeVariant?.unit || listing?.unit || "unit";
  const currentStock = Number(product?.is_available) !== 1 ? 0
    : needsSelection ? null : Number(activeVariant?.stock_quantity ?? listing?.stock_quantity ?? 0);
  const currentStockKnown = Number.isFinite(currentStock) && currentStock >= 0;

  const add = () => {
    setFeedback("");
    if (variants.length && !activeVariant) return setFeedback("Please select a size or model before adding this product.");
    if (!currentStockKnown) return setFeedback("Stock availability cannot currently be verified. Please contact the shop.");
    if (currentStock === 0) return setFeedback("This selection is currently out of stock.");
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > currentStock) return setFeedback(`Enter a quantity between 1 and ${currentStock}.`);
    const result = addToCart({
      id: product.product_id, name: product.product_name, brand: product.brand,
      price: currentPrice, unit: currentUnit, image_url: images[activeImage] || product.image_url || "",
      stock_quantity: currentStock, selectedVariant: activeVariant?.variant_value || "",
      variant_id: activeVariant?.variant_id ?? null, variant_name: activeVariant?.variant_name || "",
      variant_sku: activeVariant?.sku || ""
    }, quantity);
    setFeedback(result?.success ? "Added to your cart." : result?.message || "Could not add this item to your cart.");
  };

  const whatsapp = (number) => {
    const message = `Hello Zam Zam Traders, I am interested in ${product.product_name} (${product.brand || "Standard"}). ${selectedVariant ? `Variant: ${activeVariant?.variant_value || selectedVariant}. ` : ""}Quantity: ${quantity} ${currentUnit}. Please confirm current price and availability.`;
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  };

  if (loading) return <main className="pdp-state">Loading product details…</main>;
  if (error || !product) return <main className="pdp-state"><h2>{error || "Product not found."}</h2><Link to="/products">Back to products</Link></main>;

  const availability = currentStock === 0 ? "Currently unavailable"
    : needsSelection ? "Select a size or model to check stock" : `${currentStock} in stock`;
  const specs = [
    ["Brand", product.brand], ["Category", product.category_name], ["Collection", product.collection_name], ["Model / Grade", product.model || product.grade],
    ["Size / Variant", activeVariant?.variant_value || product.size || product.variant], ["Unit", currentUnit],
    ["SKU", activeVariant?.sku || product.sku || product.product_code], ["Availability", availability],
  ].filter(([, value]) => value !== undefined && value !== null && value !== "");

  return <main className="pdp-page">
    <div className="pdp-breadcrumb"><Link to="/">Home</Link><span>/</span><Link to="/products">Products</Link><span>/</span><span>{product.product_name}</span></div>
    <section className="pdp-layout">
      <div className="pdp-gallery">
        <div className="pdp-main-image">
          {activeImage >= 0 && images[activeImage] ? <img src={images[activeImage]} alt={product.product_name} onError={() => { setActiveImage((current) => current + 1 < images.length ? current + 1 : -1); }} /> : <div className="pdp-no-image">Product image<br/>coming soon</div>}
        </div>
        {images.length > 1 && <div className="pdp-thumbnails">{images.map((src, index) => <button className={activeImage === index ? "active" : ""} key={`${src}-${index}`} onClick={() => setActiveImage(index)} aria-label={`View image ${index + 1}`}><img src={src} alt={`${product.product_name} view ${index + 1}`} /></button>)}</div>}
      </div>
      <div className="pdp-info">
        <span className="pdp-eyebrow">{[product.category_name, product.collection_name].filter(Boolean).join(" · ") || "BUILDING MATERIALS"}</span>
        <h1>{product.product_name}</h1>
        <p className="pdp-brand">{product.brand || "Zam Zam Traders Collection"}</p>
        <div className="pdp-price">{needsSelection && listing.startingPrice ? "From " : ""}₹{currentPrice.toLocaleString("en-IN")} <small>/ {currentUnit}</small></div>
        <div className={`pdp-stock ${currentStockKnown && currentStock > 0 ? "in" : currentStock === 0 ? "out" : "unknown"}`}>{availability}</div>
        {variants.length > 0 && <section className="pdp-variant-list"><h3>Choose size or model</h3><div className="pdp-variant-grid">{variants.map((variant) => { const variantStock = variant.stock_quantity == null ? null : Number(variant.stock_quantity); const available = Number(product.is_available) === 1 && inStock(variant); return <button type="button" className={`pdp-variant-option ${String(selectedVariant) === String(variant.variant_id) ? "selected" : ""}`} key={variant.variant_id || variant.variant_value} onClick={() => { setSelectedVariant(String(variant.variant_id)); setQuantity(1); setFeedback(""); }} disabled={!available}><strong>{variant.variant_value || variant.name}</strong><span>₹{Number(variant.price ?? product.price).toLocaleString("en-IN")} / {variant.unit || product.unit || "unit"}</span><small>{variantStock === null ? "Stock not configured" : available ? `${variantStock} available` : "Out of stock / unavailable"}</small></button>; })}</div><p>Prices and stock are specific to each selected size or model.</p></section>}
        <label className="pdp-field">Quantity<div className="pdp-quantity"><button onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</button><input type="number" min="1" max={currentStockKnown ? currentStock : undefined} value={quantity} onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}/><button onClick={() => setQuantity((q) => q + 1)} disabled={!currentStockKnown || quantity + 1 > currentStock} aria-label="Increase quantity">+</button></div></label>
        <div className="pdp-total"><span>Estimated total</span><strong>₹{(currentPrice * quantity).toLocaleString("en-IN")}</strong></div>
        <button className="pdp-primary" onClick={add} disabled={needsSelection || !currentStockKnown || currentStock < 1}>Add to cart</button>
        <div className="pdp-whatsapp"><span>Need a bulk quote or product advice?</span>{whatsappContacts.map((c) => <button key={c.number} onClick={() => whatsapp(c.number)}>Enquire via {c.name}</button>)}</div>
        {feedback && <p className="pdp-feedback" role="status">{feedback}</p>}
        <p className="pdp-note">Prices and availability may change. Please confirm before placing a bulk order.</p>
      </div>
    </section>
    <section className="pdp-detail-section">
      <div className="pdp-tabs"><button className={activeTab === "description" ? "selected" : ""} onClick={() => setActiveTab("description")}>Description</button><button className={activeTab === "specifications" ? "selected" : ""} onClick={() => setActiveTab("specifications")}>Specifications</button></div>
      {activeTab === "description" ? <p>{product.description || "Contact Zam Zam Traders for product details, bulk pricing and availability."}</p> : <dl className="pdp-specs">{specs.length ? specs.map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>) : <p>Specifications have not been added yet.</p>}</dl>}
    </section>
    {related.length > 0 && <section className="pdp-related"><div className="pdp-section-heading"><span>EXPLORE MORE</span><h2>Related products</h2></div><div className="pdp-related-grid">{related.map((item) => <Link to={`/products/${item.product_id}`} className="pdp-related-card" key={item.product_id}><div>{parseImages(item)[0] ? <img src={parseImages(item)[0]} alt={item.product_name}/> : <span>Image coming soon</span>}</div><small>{item.brand || item.category_name || "Building materials"}</small><strong>{item.product_name}</strong><b>₹{Number(item.price || 0).toLocaleString("en-IN")}</b></Link>)}</div></section>}
  </main>;
}

export default ProductDetails;
