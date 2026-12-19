import { catalogueItem } from "../utils/catalogue";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { getProducts } from "../services/productService";
import "./Products.css";


function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategory = searchParams.get("category") || "";
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOrder, setSortOrder] = useState("featured");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [availability, setAvailability] = useState("all");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [selectedCollection, setSelectedCollection] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getProducts()
      .then((data) => {
        if (!Array.isArray(data)) throw new Error("Invalid products response");
        if (active) setProducts(data);
      })
      .catch((err) => {
        console.error("Error fetching products:", err);
        if (active) setError("We couldn't load the catalogue. Please try again.");
      })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const categories = useMemo(() => [...new Set(products
    .map((p) => p.category_name).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [products]);

  const brands = useMemo(() => [...new Set(products
    .filter((p) => !selectedCategory || (p.category_name || "").toLowerCase() === selectedCategory.toLowerCase())
    .map((p) => p.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [products, selectedCategory]);
  const collections = useMemo(() => [...new Set(products
    .filter((p) => !selectedCategory || (p.category_name || "").toLowerCase() === selectedCategory.toLowerCase())
    .map((p) => p.collection_name).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [products, selectedCategory]);
  const sizes = useMemo(() => [...new Set(products
    .filter((p) => !selectedCategory || (p.category_name || "").toLowerCase() === selectedCategory.toLowerCase())
    .flatMap((p) => (p.variants || []).map((v) => v.variant_value).filter(Boolean)))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), [products, selectedCategory]);

  const filteredProducts = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();
    const filtered = products
      .map(p => catalogueItem(p, { selectedSize, minPrice, maxPrice, availability }))
      .filter(Boolean).filter((p) => {
      const name = (p.product_name || "").toLowerCase();
      const brand = (p.brand || "").toLowerCase();
      const category = (p.category_name || "").toLowerCase();
      const collection = (p.collection_name || "").toLowerCase();
      return (!selectedCategory || category === selectedCategory.toLowerCase())
        && (!selectedBrand || (p.brand || "") === selectedBrand)
        && (!selectedCollection || (p.collection_name || "") === selectedCollection)
        && (!search || [name, brand, category, collection, ...(p.variants || []).flatMap(v => [v.variant_value, v.sku])]
          .some(value => String(value || "").toLowerCase().includes(search)));
    });
    return filtered.sort((a, b) => {
      if (sortOrder === "price-low") return Number(a.price) - Number(b.price);
      if (sortOrder === "price-high") return Number(b.price) - Number(a.price);
      if (sortOrder === "name") return (a.product_name || "").localeCompare(b.product_name || "");
      return 0;
    });
  }, [products, selectedCategory, selectedBrand, selectedCollection, selectedSize, searchTerm, minPrice, maxPrice, availability, sortOrder]);

  const clearFilters = () => {
    setSearchTerm(""); setMinPrice(""); setMaxPrice(""); setAvailability("all"); setSortOrder("featured"); setSelectedBrand(""); setSelectedCollection(""); setSelectedSize("");
    setSearchParams({});
  };

  const invalidPriceRange = minPrice !== "" && maxPrice !== "" && Number(minPrice) > Number(maxPrice);

  return (
    <main className="catalog-page">
      <section className="catalog-hero">
        <div className="catalog-hero-copy">
          <span className="catalog-kicker">THE ZAM ZAM COLLECTION</span>
          <h1>Materials for<br /><em>better builds.</em></h1>
          <p>Explore dependable building materials, compare options and find what your project needs.</p>
          <div className="catalog-trust"><span>✓ Carefully selected materials</span><span>✓ Clear pricing</span><span>✓ Local support</span></div>
        </div>
        <div className="catalog-hero-art" role="img" aria-label="Premium building materials including cement, steel, pipes and tiles">
          <div className="catalog-art-label"><small>01 / MATERIALS THAT MATTER</small><strong>Build on<br />confidence.</strong><span>ZAM ZAM TRADERS</span></div>
        </div>
      </section>

      <section className="catalog-main" aria-label="Product catalogue">
        <div className="catalog-heading-row">
          <div><span className="catalog-kicker">OUR CATALOGUE</span><h2>{selectedCategory ? selectedCategory : "Explore all products"}</h2><p>Find the right materials for every stage of your project.</p></div>
          <div className="catalog-total"><strong>{products.length}</strong><span>listed products</span><div className="v16-catalog-links"><a href="/wishlist">♡ Wishlist</a><a href="/compare">⇄ Compare</a></div></div>
        </div>

        <div className="catalog-toolbar">
          <label className="catalog-search"><span aria-hidden="true">⌕</span><input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search products, brands or categories" aria-label="Search products" />{searchTerm && <button type="button" onClick={() => setSearchTerm("")} aria-label="Clear search">×</button>}</label>
          <label className="catalog-sort">Sort by<select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}><option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="name">Name: A to Z</option></select></label>
        </div>

        <div className="catalog-layout">
          <aside className="catalog-filters">
            <div className="filter-title"><h3>Refine results</h3><button type="button" onClick={clearFilters}>Reset</button></div>
            <div className="filter-group"><h4>Categories</h4><button className={!selectedCategory ? "filter-choice active" : "filter-choice"} onClick={() => { setSelectedBrand(""); setSelectedCollection(""); setSelectedSize(""); setSearchParams({}); }}>All materials <span>{products.length}</span></button>{categories.map((category) => <button key={category} className={selectedCategory.toLowerCase() === category.toLowerCase() ? "filter-choice active" : "filter-choice"} onClick={() => { setSelectedBrand(""); setSelectedCollection(""); setSelectedSize(""); setSearchParams({ category }); }}>{category}<span>{products.filter((p) => (p.category_name || "").toLowerCase() === category.toLowerCase()).length}</span></button>)}</div>
            {selectedCategory && brands.length > 0 && <div className="filter-group"><h4>Brands & collections</h4><button className={!selectedBrand ? "filter-choice active" : "filter-choice"} onClick={() => setSelectedBrand("")}>All brands</button>{brands.map((brand) => <button key={brand} className={selectedBrand === brand ? "filter-choice active" : "filter-choice"} onClick={() => setSelectedBrand(brand)}>{brand}</button>)}</div>}
            {selectedCategory && collections.length > 0 && <div className="filter-group"><h4>Collections</h4><button className={!selectedCollection ? "filter-choice active" : "filter-choice"} onClick={() => setSelectedCollection("")}>All collections</button>{collections.map((collection) => <button key={collection} className={selectedCollection === collection ? "filter-choice active" : "filter-choice"} onClick={() => setSelectedCollection(collection)}>{collection}<span>{products.filter((p) => p.collection_name === collection && (!selectedCategory || (p.category_name || "").toLowerCase() === selectedCategory.toLowerCase())).length}</span></button>)}</div>}
            {selectedCategory && sizes.length > 0 && <div className="filter-group"><h4>Sizes / models</h4><button className={!selectedSize ? "filter-choice active" : "filter-choice"} onClick={() => setSelectedSize("")}>All sizes</button>{sizes.map((size) => <button key={size} className={selectedSize === size ? "filter-choice active" : "filter-choice"} onClick={() => setSelectedSize(size)}>{size}</button>)}</div>}
            <div className="filter-group"><h4>Price range (₹)</h4><div className="price-inputs"><input type="number" min="0" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="Min" aria-label="Minimum price"/><span>to</span><input type="number" min="0" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="Max" aria-label="Maximum price"/></div></div>
            <div className="filter-group"><h4>Availability</h4><label className="radio-choice"><input type="radio" name="availability" checked={availability === "all"} onChange={() => setAvailability("all")}/> All products</label><label className="radio-choice"><input type="radio" name="availability" checked={availability === "available"} onChange={() => setAvailability("available")}/> In stock</label><label className="radio-choice"><input type="radio" name="availability" checked={availability === "unavailable"} onChange={() => setAvailability("unavailable")}/> Out of stock</label></div>
          </aside>

          <div className="catalog-results">
            <div className="catalog-results-top"><p>Showing <strong>{filteredProducts.length}</strong> of {products.length} products</p><span>{selectedCategory ? `Browsing ${selectedCategory}${selectedBrand ? ` · ${selectedBrand}` : ""}` : "Prices shown in Indian Rupees"}</span></div>
            {loading ? <div className="catalog-state"><span className="catalog-loader"/><h3>Preparing the catalogue</h3><p>Loading the latest products and availability.</p></div>
              : error ? <div className="catalog-state"><h3>Catalogue unavailable</h3><p>{error}</p><button className="catalog-retry" onClick={() => window.location.reload()}>Try again</button></div>
              : invalidPriceRange ? <div className="catalog-state"><h3>Check your price range</h3><p>The minimum price cannot be greater than the maximum price.</p></div>
              : filteredProducts.length === 0 ? <div className="catalog-state"><h3>No matching materials</h3><p>Try another search or clear some filters.</p><button className="catalog-retry" onClick={clearFilters}>Clear filters</button></div>
              : <div className="catalog-grid">{filteredProducts.map((product) => <ProductCard key={product.product_id} product={product} />)}</div>}
          </div>
        </div>
      </section>
    </main>
  );
}

export default Products;
