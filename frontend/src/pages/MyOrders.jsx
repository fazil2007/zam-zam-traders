import { useState } from "react";
import { Link } from "react-router-dom";
import "./MyOrders.css";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const steps = [
  { name: "Pending", title: "Request received", detail: "Your order request has reached our team." },
  { name: "Confirmed", title: "Order confirmed", detail: "The order details have been reviewed." },
  { name: "Processing", title: "Preparing your order", detail: "Your materials are being prepared." },
  { name: "Delivered", title: "Delivered", detail: "Your order has been marked as delivered." },
];

function MyOrders() {
  const [orderId, setOrderId] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function trackOrder(event) {
    event.preventDefault();
    setLoading(true); setError(""); setOrder(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/orders/track`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: orderId, phone: phone.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "We couldn't find an order matching those details.");
      setOrder(data);
    } catch (err) {
      setError(err.message || "Unable to connect to the server. Please try again.");
    } finally { setLoading(false); }
  }

  const currentIndex = order ? steps.findIndex((step) => step.name === order.order_status) : -1;
  const date = (value) => {
    if (!value) return "Date unavailable";
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? "Date unavailable" : parsed.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  };

  return (
    <main className="orders-page">
      <div className="orders-wrap">
        <header className="orders-hero">
          <span className="orders-kicker">ZAM ZAM TRADERS · ORDER CARE</span>
          <h1>Every order, <em>kept in view.</em></h1>
          <p>Track your building-material order with your order ID and the phone number used at checkout.</p>
          <div className="orders-hero-foot"><span>01 / ORDER LOOKUP</span><span>SECURE CUSTOMER ACCESS</span></div>
        </header>

        <section className="orders-lookup">
          <div className="orders-lookup-copy"><span className="orders-number">01</span><div><h2>Find your order</h2><p>Enter the details from your order confirmation.</p></div></div>
          <form onSubmit={trackOrder} className="orders-form">
            <label>Order ID<input type="number" min="1" step="1" value={orderId} onChange={(e) => setOrderId(e.target.value)} placeholder="e.g. 1024" required /></label>
            <label>Checkout phone number<input type="tel" autoComplete="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number used at checkout" maxLength={20} required /></label>
            <button type="submit" disabled={loading}>{loading ? "Looking up…" : "Track my order <"}</button>
          </form>
          {error && <div className="orders-error" role="alert">{error}</div>}
          <p className="orders-privacy">Your order is only shown when both the order ID and checkout phone number match.</p>
        </section>

        {order && (
          <section className="orders-result" aria-live="polite">
            <div className="orders-result-head"><div><span className="orders-kicker">ORDER DETAILS</span><h2>Order #{order.order_id}</h2><p>Placed {date(order.created_at)}</p></div><span className={`orders-status ${String(order.order_status || "").toLowerCase()}`}>{order.order_status}</span></div>
            <div className="orders-customer-strip"><div><small>Customer</small><strong>{order.customer_name || "Customer"}</strong></div><div><small>Order total</small><strong>{money(order.total_amount)}</strong></div></div>

            {order.order_status === "Cancelled" ? (
              <div className="orders-cancelled"><strong>Order cancelled</strong><p>This order has been cancelled. Please contact the shop if you need assistance.</p></div>
            ) : (
              <div className="orders-progress"><div className="orders-section-title"><div><span className="orders-kicker">LIVE PROGRESS</span><h3>Order journey</h3></div><span>{currentIndex >= 0 ? `${currentIndex + 1} of ${steps.length} steps` : "Status update"}</span></div>
                <div className="orders-steps">{steps.map((step, index) => <div key={step.name} className={`orders-step ${index <= currentIndex && currentIndex >= 0 ? "done" : ""} ${index === currentIndex ? "active" : ""}`}><span className="orders-step-dot">{index < currentIndex ? "✓" : `0${index + 1}`}</span><div><strong>{step.title}</strong><small>{step.detail}</small></div></div>)}</div>
                {currentIndex < 0 && <p className="orders-note">Current status: <strong>{order.order_status || "Awaiting update"}</strong></p>}
              </div>
            )}

            <div className="orders-section-title products-title"><div><span className="orders-kicker">YOUR PURCHASE</span><h3>Items in this order</h3></div><span>{Array.isArray(order.items) ? order.items.length : 0} line items</span></div>
            {!Array.isArray(order.items) || order.items.length === 0 ? <p className="orders-note">No product details were returned for this order.</p> : <div className="orders-table-wrap"><table className="orders-table"><thead><tr><th>Product</th><th>Brand</th><th>Quantity</th><th>Unit price</th><th>Subtotal</th></tr></thead><tbody>{order.items.map((item, index) => <tr key={`${item.product_name}-${index}`}><td data-label="Product"><strong>{item.product_name}</strong>{item.variant_value && <small style={{ display: "block" }}>{item.variant_name || "Variant"}: {item.variant_value}</small>}</td><td data-label="Brand">{item.brand || "—"}</td><td data-label="Quantity">{Number(item.quantity)} {item.unit || "unit"}</td><td data-label="Unit price">{money(item.price)}</td><td data-label="Subtotal"><strong>{money(item.subtotal ?? Number(item.quantity) * Number(item.price))}</strong></td></tr>)}</tbody></table></div>}
            <div className="orders-total"><span>Total order value</span><strong>{money(order.total_amount)}</strong></div>
            <div className="orders-result-actions"><button type="button" onClick={() => window.print()}>Print order summary</button><button type="button" className="orders-secondary" onClick={() => { setOrder(null); setOrderId(""); setPhone(""); }}>Track another order</button></div>
          </section>
        )}

        <footer className="orders-footer"><div><span className="orders-kicker">NEED A HAND?</span><h3>We're here to help.</h3><p>For delivery updates or order questions, contact the Zam Zam Traders team.</p></div><Link to="/products">Continue shopping <span>→</span></Link></footer>
      </div>
    </main>
  );
}

export default MyOrders;
