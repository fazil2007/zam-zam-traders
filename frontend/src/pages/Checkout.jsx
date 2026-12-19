import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useCart } from "../context/useCart";
import "./CartCheckout.css";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
const money = (value) => Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

function Checkout() {
  const { cartItems, cartTotal, cartCount, clearCart } = useCart();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState({ name: "", phone: "", address: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (event) => setCustomer((current) => ({ ...current, [event.target.name]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!cartItems.length) return setError("Your cart is empty. Add products before checkout.");
    const phoneDigits = customer.phone.replace(/\D/g, "");
    if (phoneDigits.length < 10 || phoneDigits.length > 13) return setError("Enter a valid phone number, including country code if needed.");
    if (customer.name.trim().length < 2) return setError("Enter your full name.");
    if (customer.address.trim().length < 10) return setError("Please enter a complete delivery address.");

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customer.name.trim(),
          phone: customer.phone.trim(),
          delivery_address: customer.address.trim(),
          items: cartItems.map((item) => ({ product_id: Number(item.id), variant_id: item.variant_id == null ? null : Number(item.variant_id), quantity: Number(item.quantity) })),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Unable to place your order. Please try again.");
      clearCart();
      navigate("/order-confirmation", { state: { orderId: result.order_id, totalAmount: result.total_amount, customerName: customer.name.trim() } });
    } catch (err) {
      console.error("Checkout error:", err);
      setError(err.message || "Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!cartItems.length) return <main className="commerce-page"><section className="commerce-shell"><div className="commerce-empty"><h2>Your cart is empty.</h2><p>Add products before starting checkout.</p><Link to="/products" className="commerce-primary-link">Browse products →</Link></div></section></main>;

  return (
    <main className="commerce-page">
      <section className="commerce-shell">
        <div className="commerce-eyebrow">ZAM ZAM TRADERS · SECURE ORDER REQUEST</div>
        <div className="commerce-heading-row"><div><h1>Checkout</h1><p>Share your details and we’ll prepare your order.</p></div><Link to="/cart" className="commerce-text-link">← Back to cart</Link></div>
        <div className="commerce-layout checkout-layout">
          <section className="checkout-card">
            <div className="checkout-step"><span>01</span><div><h2>Delivery details</h2><p>Where should we contact you about this order?</p></div></div>
            <form onSubmit={handleSubmit} className="commerce-form">
              <label htmlFor="checkout-name">Full name</label>
              <input id="checkout-name" name="name" type="text" autoComplete="name" value={customer.name} onChange={handleChange} placeholder="Your full name" maxLength={100} required />
              <label htmlFor="checkout-phone">Phone number</label>
              <input id="checkout-phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" value={customer.phone} onChange={handleChange} placeholder="e.g. 9876543210" maxLength={15} required />
              <label htmlFor="checkout-address">Delivery address</label>
              <textarea id="checkout-address" name="address" autoComplete="street-address" value={customer.address} onChange={handleChange} placeholder="Door number, street, area, city and PIN code" rows={5} maxLength={500} required />
              <div className="checkout-info"><span>i</span><p>Payment is not collected online in this checkout. Our team will confirm order details, delivery and payment arrangements.</p></div>
              {error && <p className="commerce-error" role="alert">{error}</p>}
              <button type="submit" className="commerce-checkout-link commerce-submit" disabled={loading}>{loading ? "Submitting your order…" : "Place order request →"}</button>
            </form>
          </section>
          <aside className="commerce-summary checkout-summary-card">
            <span className="commerce-brand">YOUR ORDER</span><h2>Order summary</h2>
            <div className="checkout-products">{cartItems.map((item) => <div className="checkout-product-row" key={`${item.id}:${item.variant_id ?? "base"}`}><div><strong>{item.name}</strong>{item.selectedVariant && <span>{item.variant_name || "Variant"}: {item.selectedVariant}</span>}<span>{item.quantity} × ₹{money(item.price)} / {item.unit || "unit"}</span></div><b>₹{money(Number(item.price) * Number(item.quantity))}</b></div>)}</div>
            <div className="commerce-summary-row"><span>Total products</span><strong>{cartCount}</strong></div>
            <div className="commerce-summary-total"><span>Estimated total</span><strong>₹{money(cartTotal)}</strong></div>
            <p className="commerce-summary-note">The server verifies current prices and available stock before creating your order. The final total may change if catalogue prices have changed.</p>
          </aside>
        </div>
      </section>
    </main>
  );
}

export default Checkout;
