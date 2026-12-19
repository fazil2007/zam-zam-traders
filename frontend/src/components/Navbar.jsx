import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useCart } from "../context/useCart";

function Navbar() {
  const { cartCount } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="site-header">
      <nav className="zz-navbar" aria-label="Main navigation">
        <Link to="/" className="zz-navbar-brand" onClick={closeMenu}>
          <span className="brand-mark" aria-hidden="true">ZZ</span>
          <span className="brand-copy"><strong>Zam Zam Traders</strong><small>BUILDING MATERIALS & MORE</small></span>
        </Link>
        <button className="nav-toggle" type="button" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
          <span></span><span></span><span></span>
        </button>
        <div className={`zz-navbar-links ${menuOpen ? "is-open" : ""}`}>
          <NavLink to="/" end onClick={closeMenu}>Home</NavLink>
          <NavLink to="/products" onClick={closeMenu}>Products</NavLink>
          <NavLink to="/wishlist" onClick={closeMenu}>Wishlist</NavLink>
          <NavLink to="/compare" onClick={closeMenu}>Compare</NavLink>
          <NavLink to="/quotation" onClick={closeMenu}>Get a Quotation</NavLink>
          <NavLink to="/orders" onClick={closeMenu}>My Orders</NavLink>
          <NavLink to={sessionStorage.getItem("adminToken") ? "/admin" : "/admin/login"} onClick={closeMenu}>Admin</NavLink>
          <Link to="/cart" className="nav-cart" onClick={closeMenu}><span aria-hidden="true">▱</span> Cart <b>{cartCount}</b></Link>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
