import { Link } from "react-router-dom";
import { useCart } from "../context/useCart";
import "./CartCheckout.css";

const money = (value) => Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

function Cart() {
  const { cartItems, updateQuantity, removeFromCart, clearCart, cartCount, cartTotal } = useCart();

  return (
    <main className="commerce-page">
      <section className="commerce-shell">
        <div className="commerce-eyebrow">ZAM ZAM TRADERS · YOUR SELECTION</div>
        <div className="commerce-heading-row">
          <div><h1>Your shopping cart</h1><p>Review your materials before moving to checkout.</p></div>
          {cartItems.length > 0 && <span className="commerce-count">{cartCount} {cartCount === 1 ? "item" : "items"}</span>}
        </div>

        {cartItems.length === 0 ? (
          <div className="commerce-empty">
            <div className="commerce-empty-icon">▱</div>
            <h2>Your cart is waiting for a project.</h2>
            <p>Explore our building materials and add the products you need.</p>
            <Link to="/products" className="commerce-primary-link">Explore products <span>→</span></Link>
          </div>
        ) : (
          <div className="commerce-layout">
            <section className="commerce-items" aria-label="Cart items">
              <div className="commerce-list-heading"><span>PRODUCT</span><span>QUANTITY</span><span>SUBTOTAL</span></div>
              {cartItems.map((item) => (
                <article className="commerce-cart-item" key={`${item.id}:${item.variant_id ?? "base"}`}>
                  <div className="commerce-product-visual">
                    {item.image_url ? <img src={item.image_url} alt={item.name} onError={(event) => { event.currentTarget.style.display = "none"; }} /> : <span>ZZ</span>}
                  </div>
                  <div className="commerce-product-copy">
                    <span className="commerce-brand">{item.brand || "Zam Zam Traders"}</span>
                    <h3>{item.name}</h3>
                    {item.selectedVariant && <p className="commerce-variant-label">{item.variant_name || "Variant"}: {item.selectedVariant}</p>}
                    <p>₹{money(item.price)} / {item.unit || "unit"}</p>
                    <button className="commerce-remove" type="button" onClick={() => removeFromCart(`${item.id}:${item.variant_id ?? "base"}`)}>Remove item</button>
                  </div>
                  <div className="commerce-quantity" aria-label={`Quantity for ${item.name}`}>
                    <button type="button" onClick={() => updateQuantity(`${item.id}:${item.variant_id ?? "base"}`, item.quantity - 1)} disabled={item.quantity <= 1} aria-label="Decrease quantity">−</button>
                    <span>{item.quantity}</span>
                    <button type="button" onClick={() => updateQuantity(`${item.id}:${item.variant_id ?? "base"}`, item.quantity + 1)} aria-label="Increase quantity">+</button>
                  </div>
                  <div className="commerce-line-total">₹{money(Number(item.price) * Number(item.quantity))}</div>
                </article>
              ))}
              <div className="commerce-cart-footer"><Link to="/products" className="commerce-text-link">← Continue shopping</Link><button type="button" className="commerce-clear" onClick={() => { if (window.confirm("Remove all products from your cart?")) clearCart(); }}>Clear cart</button></div>
            </section>

            <aside className="commerce-summary">
              <span className="commerce-brand">ORDER SUMMARY</span>
              <h2>Cart total</h2>
              <div className="commerce-summary-row"><span>Items ({cartCount})</span><strong>₹{money(cartTotal)}</strong></div>
              <div className="commerce-summary-row"><span>Delivery</span><strong>To be confirmed</strong></div>
              <div className="commerce-summary-total"><span>Estimated total</span><strong>₹{money(cartTotal)}</strong></div>
              <p className="commerce-summary-note">Final pricing, stock and delivery charges are confirmed when your order is processed.</p>
              <Link to="/checkout" className="commerce-checkout-link">Continue to checkout <span>→</span></Link>
              <div className="commerce-trust"><span>✓</span><p>Your order is checked against live stock before it is accepted.</p></div>
            </aside>
          </div>
        )}
      </section>
    </main>
  );
}

export default Cart;
