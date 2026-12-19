import { useInitialLoad } from "../services/useInitialLoad";
import { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminPayments.css";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/payments`;
const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const dateLabel = (value) => value ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";

export default function AdminPayments() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [orders, setOrders] = useState([]);
  const [history, setHistory] = useState([]);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ amount: "", payment_method: "UPI", reference: "", notes: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const headers = () => ({ Authorization: `Bearer ${sessionStorage.getItem("adminToken") || ""}` });
  const load = useCallback(async (signal) => {
    const token = sessionStorage.getItem("adminToken");
    if (!token) { navigate("/admin/login", { replace: true }); return; }
    try {
      const [summaryRes, ordersRes, historyRes] = await Promise.all([
        fetch(`${API}/summary`, { signal, headers: headers() }),
        fetch(API, { signal, headers: headers() }),
        fetch(`${API}/history`, { signal, headers: headers() }),
      ]);
      if ([summaryRes, ordersRes, historyRes].some((r) => r.status === 401)) {
        sessionStorage.removeItem("adminToken"); sessionStorage.removeItem("adminUser");
        navigate("/admin/login", { replace: true }); return;
      }
      const [summaryData, orderData, historyData] = await Promise.all([summaryRes.json(), ordersRes.json(), historyRes.json()]);
      if (!summaryRes.ok) throw new Error(summaryData.message || "Unable to load payment summary.");
      if (!ordersRes.ok) throw new Error(orderData.message || "Unable to load orders.");
      if (!historyRes.ok) throw new Error(historyData.message || "Unable to load payment history.");
      setSummary(summaryData); setOrders(Array.isArray(orderData) ? orderData : []); setHistory(Array.isArray(historyData) ? historyData : []);
    } catch (err) {
      if (!signal?.aborted) setError(err.message || "Unable to connect to payment services."); }
    finally { if (!signal?.aborted) setLoading(false); }
  }, [navigate]);

  useInitialLoad(load);

  const filtered = useMemo(() => orders.filter((order) => `${order.order_id} ${order.customer_name} ${order.phone}`.toLowerCase().includes(search.toLowerCase().trim())), [orders, search]);

  async function recordPayment(event) {
    event.preventDefault();
    if (!selected) return;
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch(`${API}/${selected.order_id}`, {
        method: "POST", headers: { ...headers(), "Content-Type": "application/json" }, body: JSON.stringify(form),
      });
      const data = await response.json();
      if (response.status === 401) { sessionStorage.removeItem("adminToken"); navigate("/admin/login", { replace: true }); return; }
      if (!response.ok) throw new Error(data.message || "Unable to record payment.");
      setNotice(`Payment ${money(form.amount)} recorded for order #${selected.order_id}. Remaining balance: ${money(data.balance_due)}.`);
      setSelected(null); setForm({ amount: "", payment_method: "UPI", reference: "", notes: "" });
      await load();
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }

  return <main className="payments-page">
    <section className="payments-hero"><div><span className="payments-kicker">ZAM ZAM TRADERS · FINANCE DESK</span><h1>Every payment,<br /><em>clearly accounted.</em></h1><p>Record customer receipts, monitor outstanding balances and review your collection history.</p></div><div className="payments-hero-mark"><small>PAYMENTS · 01</small><strong>ZZ</strong><span>TRADERS</span></div></section>
    {error && <div className="payments-alert payments-alert-error">{error}</div>}
    {notice && <div className="payments-alert payments-alert-success">{notice}</div>}
    <section className="payments-stats">
      <article><span>Total order value</span><strong>{money(summary?.order_value)}</strong><small>Excludes cancelled orders</small></article>
      <article><span>Amount collected</span><strong>{money(summary?.collected)}</strong><small>Receipts recorded in ledger</small></article>
      <article><span>Outstanding balance</span><strong>{money(summary?.outstanding)}</strong><small>Remaining against active orders</small></article>
      <article><span>Orders with payments</span><strong>{Number(summary?.orders_with_payments || 0)}</strong><small>At least one receipt recorded</small></article>
    </section>

    <section className="payments-panel"><div className="payments-panel-head"><div><span className="payments-kicker">RECEIVABLES</span><h2>Order payment status</h2><p>Select an order to record a full or partial payment.</p></div><button className="payments-button secondary" onClick={() => { setLoading(true); setError(""); load(); }}>↻ Refresh</button></div>
      <input className="payments-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order, customer or phone…" />
      {loading ? <div className="payments-empty">Loading payment records…</div> : !filtered.length ? <div className="payments-empty">No active orders found.</div> : <div className="payments-table-wrap"><table className="payments-table"><thead><tr><th>Order</th><th>Customer</th><th>Order total</th><th>Paid</th><th>Balance due</th><th>Status</th><th></th></tr></thead><tbody>{filtered.map((order) => <tr key={order.order_id}><td><strong>#{order.order_id}</strong><small>{dateLabel(order.created_at)}</small></td><td>{order.customer_name}<small>{order.phone}</small></td><td>{money(order.total_amount)}</td><td>{money(order.paid_amount)}</td><td className="payments-balance">{money(order.balance_due)}</td><td><span className={`payments-status ${order.payment_status === "Paid" ? "paid" : order.payment_status === "Partially paid" ? "partial" : "unpaid"}`}>{order.payment_status}</span></td><td><button className="payments-button small" disabled={Number(order.balance_due) <= 0} onClick={() => { setSelected(order); setForm({ amount: Number(order.balance_due).toFixed(2), payment_method: "UPI", reference: "", notes: "" }); setError(""); setNotice(""); }}>Record payment</button></td></tr>)}</tbody></table></div>}
    </section>

    {selected && <section className="payments-panel payments-form-panel"><div className="payments-panel-head"><div><span className="payments-kicker">NEW RECEIPT · ORDER #{selected.order_id}</span><h2>Record customer payment</h2><p>{selected.customer_name} · {selected.phone} · Balance {money(selected.balance_due)}</p></div><button className="payments-button secondary" onClick={() => setSelected(null)}>Close</button></div>
      <form className="payments-form" onSubmit={recordPayment}><label>Amount received (₹)<input type="number" min="0.01" max={Number(selected.balance_due).toFixed(2)} step="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></label><label>Payment method<select value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })}><option>UPI</option><option>Cash</option><option>Bank transfer</option><option>Card</option><option>Cheque</option><option>Other</option></select></label><label>Transaction reference (optional)<input maxLength="120" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder="UPI UTR / bank reference / receipt no." /></label><label>Notes (optional)<input maxLength="500" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Short payment note" /></label><div className="payments-form-actions"><button className="payments-button" type="submit" disabled={saving}>{saving ? "Saving…" : "Save payment"}</button><button className="payments-button secondary" type="button" onClick={() => setSelected(null)}>Cancel</button></div></form>
    </section>}

    <section className="payments-panel"><div className="payments-panel-head"><div><span className="payments-kicker">CASHFLOW RECORDS</span><h2>Recent payment history</h2><p>Latest receipts saved to your TiDB payment ledger.</p></div></div>
      {!history.length ? <div className="payments-empty">No payments recorded yet. Use “Record payment” on an order to create the first receipt.</div> : <div className="payments-table-wrap"><table className="payments-table"><thead><tr><th>Receipt</th><th>Order</th><th>Date</th><th>Method</th><th>Reference</th><th>Amount received</th></tr></thead><tbody>{history.map((payment) => <tr key={payment.payment_id}><td>#{payment.payment_id}</td><td>#{payment.order_id}</td><td>{dateLabel(payment.received_at)}</td><td>{payment.payment_method}</td><td>{payment.reference || "—"}</td><td className="payments-balance">{money(payment.amount)}</td></tr>)}</tbody></table></div>}
    </section>
    <p className="payments-footnote">Payment records are receipts against existing orders. This page does not collect money or connect to a payment gateway. Verify each receipt against your cash, UPI or bank statement. Existing orders are not automatically marked as paid.</p>
  </main>;
}
