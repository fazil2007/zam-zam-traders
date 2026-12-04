import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";

function Navbar() {
  const { cartCount } = useCart();

  return (
    <nav className="zz-navbar">
      {/* SHOP LOGO AND BRAND */}
      <Link to="/" className="zz-navbar-brand">
        <img
          src="/images/zamzam-logo.png"
          alt="Zam Zam Traders Logo"
          className="zz-navbar-logo"
        />

        <span>Zam Zam Traders</span>
      </Link>

      {/* NAVIGATION LINKS */}
      <div className="zz-navbar-links">
        <Link to="/">Home</Link>

        <Link to="/products">Products</Link>

        {/* QUOTATION GENERATOR */}
        <Link to="/quotation">
          🧾 Get a Quotation
        </Link>

        {/* SHOPPING CART */}
        <Link to="/cart">
          🛒 Cart ({cartCount})
        </Link>

        {/* CUSTOMER ORDERS */}
        <Link to="/orders">My Orders</Link>

        {/* ADMIN LOGIN */}
        <Link to="/admin/login">Login</Link>
      </div>
    </nav>
  );
}

export default Navbar;