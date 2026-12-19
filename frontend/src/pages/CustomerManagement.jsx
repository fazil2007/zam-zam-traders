import { useInitialLoad } from "../services/useInitialLoad";
import { downloadCsv } from "../utils/reports";
import { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
const API_URL = `${API_BASE_URL}/api/customers`;
const ORDERS_URL = `${API_BASE_URL}/api/orders`;
const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const date = (value) => value ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";

export default function CustomerManagement() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async (signal) => {
    const token = sessionStorage.getItem("adminToken");
    if (!token) {
      sessionStorage.removeItem("adminUser");
      navigate("/admin/login", { replace: true });
      return;
    }
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [customerResponse, orderResponse] = await Promise.all([
        fetch(API_URL, { signal, headers }),
        fetch(ORDERS_URL, { signal, headers }),
      ]);
      if (customerResponse.status === 401 || orderResponse.status === 401) {
        sessionStorage.removeItem("adminToken");
        sessionStorage.removeItem("adminUser");
        navigate("/admin/login", { replace: true });
        return;
      }
      const customerData = await customerResponse.json();
      const orderData = await orderResponse.json();
      if (!customerResponse.ok) throw new Error(customerData.message || "Unable to load customers.");
      if (!orderResponse.ok) throw new Error(orderData.message || "Unable to load order history.");
      setCustomers(Array.isArray(customerData) ? customerData : []);
      setOrders(Array.isArray(orderData) ? orderData : []);
    } catch (err) {
      if (signal?.aborted) return;
      setError(err.message || "Could not connect to the server.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [navigate]);

  useInitialLoad(loadData);

  const filtered = useMemo(() => customers.filter((customer) =>
    `${customer.customer_name || ""} ${customer.phone || ""}`.toLowerCase().includes(query.toLowerCase())
  ), [customers, query]);

  const customerOrders = selected ? orders.filter((order) => order.phone === selected.phone) : [];
  const totalCustomers = customers.length;
  const totalValue = customers.reduce((sum, customer) => sum + Number(customer.total_spent || 0), 0);
  const totalOrders = customers.reduce((sum, customer) => sum + Number(customer.active_orders || 0), 0);

  function exportCsv() {
    const rows = [["Customer", "Phone", "Total orders", "Total spent", "Last order"], ...filtered.map((c) => [c.customer_name, c.phone, c.active_orders, c.total_spent, date(c.last_order_date)])];
    downloadCsv(rows, "zam-zam-customer-report.csv");
  }

  return (
    <main className="customer-page">
      <section className="customer-hero">
        <div><span className="customer-eyebrow">CUSTOMER RELATIONSHIPS</span><h1>Know your customers.</h1><p>A clear view of the people and businesses ordering from Zam Zam Traders.</p></div>
        <div className="customer-hero-mark"><span>ZZ</span><small>TRADERS · CUSTOMER DESK</small></div>
      </section>

      <section className="customer-stats">
        <article><span>Customers</span><strong>{totalCustomers}</strong><small>Unique phone numbers in orders</small></article>
        <article><span>Active orders</span><strong>{totalOrders}</strong><small>Excludes cancelled orders</small></article>
        <article><span>Order value</span><strong>{money(totalValue)}</strong><small>Non-cancelled order value</small></article>
      </section>

      <section className="customer-panel">
        <div className="customer-panel-head"><div><span className="customer-eyebrow">CUSTOMER DIRECTORY</span><h2>Customer records</h2><p>Created automatically from your existing order history.</p></div><div className="customer-actions"><button className="customer-secondary" onClick={exportCsv} disabled={!filtered.length}>Export CSV</button><button className="customer-secondary" onClick={() => { setLoading(true); setError(""); loadData(); }}>Refresh</button></div></div>
        <input className="customer-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by customer name or phone number…" />
        {loading ? <div className="customer-empty">Loading customer records…</div> : error ? <div className="customer-error">{error}</div> : !filtered.length ? <div className="customer-empty">No customer orders found yet.</div> : (
          <div className="customer-table-wrap"><table className="customer-table"><thead><tr><th>Customer</th><th>Phone</th><th>Orders</th><th>Total spent</th><th>Last order</th><th></th></tr></thead><tbody>{filtered.map((customer) => <tr key={customer.phone} className={selected?.phone === customer.phone ? "is-selected" : ""}><td><strong>{customer.customer_name || "Customer"}</strong><small>Order-history contact</small></td><td>{customer.phone}</td><td>{Number(customer.active_orders || 0)}</td><td className="customer-amount">{money(customer.total_spent)}</td><td>{date(customer.last_order_date)}</td><td><button className="customer-view" onClick={() => setSelected(selected?.phone === customer.phone ? null : customer)}>{selected?.phone === customer.phone ? "Close" : "View history"}</button></td></tr>)}</tbody></table></div>
        )}
      </section>

      {selected && <section className="customer-panel customer-history"><div className="customer-panel-head"><div><span className="customer-eyebrow">PURCHASE HISTORY</span><h2>{selected.customer_name || "Customer"}</h2><p>{selected.phone}</p></div><button className="customer-secondary" onClick={() => setSelected(null)}>Close</button></div>{customerOrders.length ? <div className="customer-table-wrap"><table className="customer-table"><thead><tr><th>Order</th><th>Date</th><th>Status</th><th>Order value</th></tr></thead><tbody>{customerOrders.map((order) => <tr key={order.order_id}><td>#{order.order_id}</td><td>{date(order.created_at)}</td><td><span className={`customer-status status-${String(order.order_status || "").toLowerCase()}`}>{order.order_status}</span></td><td className="customer-amount">{money(order.total_amount)}</td></tr>)}</tbody></table></div> : <div className="customer-empty">No order history is available for this customer.</div>}</section>}
      <p className="customer-footnote">Customer information is currently derived from order records. Email addresses, editable profiles and payment balances are not stored in the existing database, so they are not displayed here.</p>
    </main>
  );
}
