import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { readProductList, WISHLIST_KEY, writeProductList } from "../utils/productLists";
import "./ProductTools.css";
export default function Wishlist() {
 const [items,setItems]=useState(readProductList(WISHLIST_KEY));
 useEffect(()=>{const sync=()=>setItems(readProductList(WISHLIST_KEY));window.addEventListener("zamzam-product-lists-updated",sync);window.addEventListener("storage",sync);return()=>{window.removeEventListener("zamzam-product-lists-updated",sync);window.removeEventListener("storage",sync)}},[]);
 return <main className="v16-tools-page"><header><span>YOUR SAVED COLLECTION</span><h1>Wishlist</h1><p>Keep the materials and finishes you love in one place.</p></header>{items.length?<><div className="v16-tools-summary">{items.length} saved {items.length===1?"product":"products"}<button onClick={()=>writeProductList(WISHLIST_KEY,[])}>Clear wishlist</button></div><div className="catalog-grid">{items.map(p=><ProductCard key={p.product_id} product={{id:p.product_id,name:p.product_name,...p}} />)}</div></>:<section className="v16-empty"><div>♡</div><h2>Your wishlist is waiting</h2><p>Save products from the catalogue to compare options later.</p><Link to="/products">Explore products</Link></section>}</main>;
}
