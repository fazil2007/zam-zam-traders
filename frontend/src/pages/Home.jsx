import { catalogueItem } from "../utils/catalogue";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import CategoryCard from "../components/CategoryCard";
import ProductCard from "../components/ProductCard";
import { getProducts } from "../services/productService";
import { getCategories } from "../services/categoryService";

function Home() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [categoryError, setCategoryError] = useState("");
  const [productError, setProductError] = useState("");
  const shopMapLink = "https://maps.app.goo.gl/HqFMfbuJNuQAJffV8";

  useEffect(() => {
    let active = true;

    async function loadCategories() {
      try {
        const data = await getCategories();
        if (!Array.isArray(data)) throw new Error("Invalid categories response");
        if (active) setCategories(data);
      } catch (error) {
        console.error("Error fetching categories:", error);
        if (active) setCategoryError("Unable to load categories right now. Please try again shortly.");
      } finally {
        if (active) setLoadingCategories(false);
      }
    }

    async function loadProducts() {
      try {
        const data = await getProducts();
        if (!Array.isArray(data)) throw new Error("Invalid products response");
        if (active) setProducts(data.map(product => catalogueItem(product)));
      } catch (error) {
        console.error("Error fetching products:", error);
        if (active) setProductError("Unable to load featured products right now. Please browse the full catalogue.");
      } finally {
        if (active) setLoadingProducts(false);
      }
    }

    loadCategories();
    loadProducts();
    return () => { active = false; };
  }, []);

  const featuredProducts = useMemo(() => products.slice(0, 4), [products]);
  const availableProducts = products.filter((product) => Number(product.stock_quantity) > 0).length;

  return (
    <main className="storefront home-v10">
      <section className="hero home-hero-v10">
        <div className="hero-copy home-hero-copy-v10">
          <span className="eyebrow"><i /> YOUR TRUSTED BUILDING MATERIALS PARTNER</span>
          <p className="hero-overline">FROM FOUNDATION TO FINISHING</p>
          <h1>Build with confidence.<br /><em>Build with Zam Zam.</em></h1>
          <p className="hero-description-v10">
            The materials your project needs, with dependable service from a team that cares.
            Explore our range or request a quotation for your next build.
          </p>
          <div className="hero-actions">
            <Link to="/products" className="shop-button">Explore products <span>↗</span></Link>
            <Link to="/quotation" className="hero-secondary-link">Request a quotation <span>→</span></Link>
          </div>
          <div className="hero-proof">
            <span className="proof-icon">✓</span><span>Reliable materials</span>
            <span className="proof-divider" /><span>Personal service</span>
            <span className="proof-divider" /><span>Local expertise</span>
          </div>
        </div>
        <div className="hero-art home-hero-art-v10" aria-label="Zam Zam Traders premium building materials welcome">
          <div className="hero-art-glow" /><div className="hero-art-grid" />
          <div className="hero-art-caption">
            <span>THE RIGHT FOUNDATION</span>
            <strong>For every<br />great idea.</strong>
            <small>BUILD • IMPROVE • CREATE</small>
          </div>
          <div className="hero-art-number">01 <span>/ QUALITY FIRST</span></div>
          <div className="hero-art-stamp">ZZ<span>TRADERS</span></div>
          <div className="hero-art-orbit orbit-one" /><div className="hero-art-orbit orbit-two" />
        </div>
        <div className="hero-bottom-note"><span>01</span><span>YOUR PROJECT STARTS HERE</span><span className="hero-note-line" /></div>
      </section>

      <section className="trust-strip home-trust-v10" aria-label="Our service values">
        <div><span className="trust-icon">✦</span><p><strong>Quality you can trust</strong><small>Materials selected with care</small></p></div>
        <div><span className="trust-icon">▤</span><p><strong>Wide product range</strong><small>Everything for your project</small></p></div>
        <div><span className="trust-icon">◎</span><p><strong>Local support</strong><small>Here when you need us</small></p></div>
        <div><span className="trust-icon">↗</span><p><strong>Easy quotations</strong><small>Plan your purchase with ease</small></p></div>
      </section>

      <section className="home-intro-v10">
        <span className="section-kicker">THE ZAM ZAM DIFFERENCE</span>
        <h2>Everything you need to<br /><em>build it better.</em></h2>
        <p>From everyday essentials to materials for your next big project, find dependable products and helpful service in one place.</p>
        <div className="home-intro-rule"><span>ZZ</span></div>
      </section>

      <section className="categories-section content-section home-categories-v10">
        <div className="section-heading">
          <div><span className="section-kicker">BROWSE OUR RANGE</span><h2>Find what your project needs.</h2><p>Explore our product categories and discover the right materials.</p></div>
          <Link to="/products" className="text-link">Browse all products <span>→</span></Link>
        </div>
        {loadingCategories ? <p className="state-message">Loading categories...</p>
          : categoryError ? <p className="state-message error" role="alert">{categoryError}</p>
          : categories.length === 0 ? <p className="state-message">Categories will appear here soon.</p>
          : <div className="category-container">{categories.map((category) => <CategoryCard key={category.category_id} category={category} />)}</div>}
      </section>

      <section className="products-section content-section home-products-v10">
        <div className="section-heading">
          <div><span className="section-kicker">SHOP FAVOURITES</span><h2>Popular picks for your project.</h2><p>A selection from our current product catalogue.</p></div>
          <Link to="/products" className="text-link">View all products <span>→</span></Link>
        </div>
        {loadingProducts ? <p className="state-message">Loading products...</p>
          : productError ? <p className="state-message error" role="alert">{productError}</p>
          : featuredProducts.length === 0 ? <p className="state-message">Products will appear here soon.</p>
          : <div className="product-container">{featuredProducts.map((product) => <ProductCard key={product.product_id} product={product} />)}</div>}
        {!loadingProducts && !productError && products.length > 4 && <p className="home-stock-note">{availableProducts} products currently show available stock. Availability is confirmed when your order is processed.</p>}
      </section>

      <section className="home-quote-banner-v10">
        <div className="quote-banner-mark">“</div>
        <div><span className="section-kicker">PLANNING A BIGGER PROJECT?</span><h2>Tell us what you're building.</h2><p>Share the materials and quantities you need. Our team can help you plan with a quotation.</p></div>
        <Link to="/quotation" className="quote-banner-button">Request a quotation <span>↗</span></Link>
      </section>

      <section className="visit-section home-visit-v10">
        <div className="visit-copy"><span className="section-kicker">COME SAY HELLO</span><h2>Good materials.<br /><em>Good people.</em></h2><p>Visit Zam Zam Traders in Thuvarankurichy, Trichy Service Road, Tamil Nadu. We look forward to helping with your next project.</p><a href={shopMapLink} target="_blank" rel="noopener noreferrer" className="visit-button">Get directions <span>↗</span></a></div>
        <div className="map-frame"><iframe title="Zam Zam Traders location map" src="https://maps.google.com/maps?q=Thuvarankurichy%2C%20Tamil%20Nadu&z=13&output=embed" width="100%" height="350" style={{ border: 0, display: "block" }} loading="lazy" allowFullScreen referrerPolicy="no-referrer-when-downgrade" /></div>
      </section>

      <footer className="store-footer home-footer-v10">
        <Link to="/" className="footer-brand"><span className="brand-mark">ZZ</span><strong>Zam Zam Traders</strong></Link>
        <span>Quality building materials. Service you can rely on.</span>
        <div className="home-footer-links"><Link to="/products">Products</Link><Link to="/quotation">Quotations</Link><Link to="/cart">Cart</Link></div>
      </footer>
    </main>
  );
}

export default Home;
