import { useInitialLoad } from "../services/useInitialLoad";
import { formatReportDate } from "../utils/reports";
import { useCallback, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api`;

const quickActions = [
  { title: "Edit products", detail: "Update prices, collections and descriptions", to: "/admin/manage-products", icon: "✎", tone: "green" },
  { title: "Variant inventory", detail: "Manage stock by size and model", to: "/admin/variant-inventory", icon: "▤", tone: "sand" },
  { title: "Social posts", detail: "Prepare promotional materials", to: "/admin/social-ai", icon: "↗", tone: "blue" },
  { title: "Manage customers", detail: "View customer records and purchase history", to: "/admin/customers", icon: "♙", tone: "sand" },
  { title: "Payment tracking", detail: "Record receipts and review outstanding balances", to: "/admin/payments", icon: "₹", tone: "green" },
  { title: "Financial reports", detail: "Review sales, collections and receivables", to: "/admin/reports", icon: "▥", tone: "gold" },
  { title: "Add a product", detail: "List a new building material", to: "/admin/products", icon: "＋", tone: "gold" },
  { title: "Product gallery & variants", detail: "Manage images, sizes and models", to: "/admin/product-media", icon: "▧", tone: "green" },
  { title: "Manage inventory", detail: "Review quantities and reorder levels", to: "/admin/inventory", icon: "▤", tone: "green" },
  { title: "Process orders", detail: "Review and update customer orders", to: "/admin/orders", icon: "↗", tone: "blue" },
  { title: "View quotations", detail: "Respond to customer enquiries", to: "/admin/quotations", icon: "▧", tone: "sand" },
  { title: "Create GST invoice", detail: "Prepare and print customer tax invoices", to: "/admin/billing", icon: "₹", tone: "gold" },
];

function currency(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function number(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount.toLocaleString("en-IN") : "—";
}

function AdminDashboard() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [productCount, setProductCount] = useState(0);
  const [lowStock, setLowStock] = useState([]);
  const [dailySales, setDailySales] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadDashboard = useCallback(async (signal) => {
    const token = sessionStorage.getItem("adminToken");
    if (!token) {
      sessionStorage.removeItem("adminUser");
      navigate("/admin/login", { replace: true });
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    const endpoints = ["summary", "low-stock", "product-count", "daily-sales", "top-products"];

    try {
      const responses = await Promise.all(
        endpoints.map((endpoint) => fetch(`${API_URL}/analytics/${endpoint}`, { signal, headers }))
      );

      if (responses.some((response) => response.status === 401)) {
        sessionStorage.removeItem("adminToken");
        sessionStorage.removeItem("adminUser");
        navigate("/admin/login", { replace: true });
        return;
      }

      const payloads = await Promise.all(responses.map(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Some dashboard information could not be loaded.");
        return data;
      }));

      if (!Array.isArray(payloads[1]) || !Array.isArray(payloads[3]) || !Array.isArray(payloads[4])) {
        throw new Error("The analytics service returned an unexpected response.");
      }

      setSummary(payloads[0]);
      setLowStock(payloads[1]);
      setProductCount(Number(payloads[2]?.total_products) || 0);
      setDailySales(payloads[3]);
      setTopProducts(payloads[4].slice(0, 5));
      setLastUpdated(new Date());
    } catch (err) {
      if (signal?.aborted) return;
      console.error("Dashboard loading error:", err);
      setError(err.message || "Unable to load dashboard data. Please try again.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [navigate]);

  useInitialLoad(loadDashboard);

  const chartData = useMemo(() => dailySales.map((item) => ({
    ...item,
    label: formatReportDate(item.sales_date),
    total_sales: Number(item.total_sales) || 0,
  })), [dailySales]);

  const stats = [
    { label: "Total products", value: number(productCount), note: "Products in your catalogue", icon: "▦", className: "products" },
    { label: "Orders received", value: number(summary?.total_orders), note: "Excluding cancelled orders", icon: "▣", className: "orders" },
    { label: "Total order value", value: currency(summary?.total_order_value), note: "Value of non-cancelled orders", icon: "₹", className: "revenue" },
    { label: "Pending orders", value: number(summary?.pending_orders), note: "Awaiting further action", icon: "◷", className: "pending" },
  ];

  return (
    <main className="admin-dashboard zz-admin-dashboard">
      <section className="zz-admin-welcome">
        <div className="zz-admin-welcome-copy">
          <span className="zz-admin-kicker">ZAM ZAM TRADERS · BUSINESS OVERVIEW</span>
          <h1>Your business,<br /><em>at a glance.</em></h1>
          <p>Keep track of orders, stock and sales from one calm, clear workspace.</p>
          <div className="zz-admin-welcome-actions">
            <button type="button" className="zz-admin-secondary" onClick={() => {
              sessionStorage.removeItem("adminToken");
              sessionStorage.removeItem("adminUser");
              navigate("/admin/login", { replace: true });
            }}>Sign out</button>
            <Link to="/admin/orders" className="zz-admin-primary">View orders <span>↗</span></Link>
            <Link to="/admin/analytics" className="zz-admin-secondary">Explore analytics</Link>
          </div>
        </div>
        <div className="zz-admin-welcome-art" aria-hidden="true">
          <div className="zz-admin-art-orbit orbit-one" />
          <div className="zz-admin-art-orbit orbit-two" />
          <div className="zz-admin-art-stamp"><strong>ZZ</strong><span>TRADERS</span></div>
          <div className="zz-admin-art-caption"><span>BUILT ON TRUST</span><strong>Strong<br />foundations.</strong></div>
          <span className="zz-admin-art-index">01 / CONTROL CENTRE</span>
        </div>
      </section>

      <div className="zz-admin-section-bar">
        <div><span className="zz-admin-kicker">LIVE BUSINESS SNAPSHOT</span><h2>All-time overview</h2></div>
        <div className="zz-admin-refresh-wrap">
          {lastUpdated && <span>Updated {lastUpdated.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>}
          <button type="button" onClick={() => { setLoading(true); setError(""); loadDashboard(); }} disabled={loading} className="zz-admin-refresh">{loading ? "Refreshing…" : "↻ Refresh"}</button>
        </div>
      </div>

      {error && <div className="zz-admin-error" role="alert"><span>{error}</span><button type="button" onClick={() => { setLoading(true); setError(""); loadDashboard(); }}>Try again</button></div>}

      <section className="zz-admin-stat-grid" aria-label="Business statistics">
        {stats.map((stat) => (
          <article className={`zz-admin-stat-card ${stat.className}`} key={stat.label}>
            <div className="zz-admin-stat-top"><span>{stat.label}</span><b>{stat.icon}</b></div>
            <strong>{loading ? "—" : stat.value}</strong>
            <small>{stat.note}</small>
          </article>
        ))}
      </section>

      <section className="zz-admin-main-grid">
        <article className="zz-admin-panel zz-admin-sales-panel">
          <div className="zz-admin-panel-heading"><div><span className="zz-admin-kicker">RECENT PERFORMANCE</span><h2>Sales activity</h2><p>Daily order value over the last seven days</p></div><Link to="/admin/analytics">Full report ↗</Link></div>
          {loading ? <div className="zz-admin-empty">Loading sales activity…</div> : chartData.length ? (
            <div className="zz-admin-chart"><ResponsiveContainer width="100%" height={260}><AreaChart data={chartData} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
              <defs><linearGradient id="zzSalesFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#b99a60" stopOpacity={0.28} /><stop offset="95%" stopColor="#b99a60" stopOpacity={0.015} /></linearGradient></defs>
              <CartesianGrid stroke="#edf0e9" strokeDasharray="3 5" vertical={false} />
              <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#89938a", fontSize: 11 }} dy={10} />
              <YAxis axisLine={false} tickLine={false} width={58} tick={{ fill: "#89938a", fontSize: 10 }} tickFormatter={(value) => value >= 1000 ? `₹${Math.round(value / 1000)}k` : `₹${value}`} />
              <Tooltip formatter={(value) => [currency(value), "Order value"]} contentStyle={{ border: "1px solid #e8ebe3", borderRadius: 10, boxShadow: "0 10px 30px rgba(28,48,35,.1)" }} />
              <Area type="monotone" dataKey="total_sales" stroke="#285b43" strokeWidth={2.5} fill="url(#zzSalesFill)" activeDot={{ r: 5, fill: "#c5a66a", stroke: "#fff", strokeWidth: 2 }} />
            </AreaChart></ResponsiveContainer></div>
          ) : <div className="zz-admin-empty">No sales activity is available for this period yet.</div>}
        </article>

        <article className="zz-admin-panel zz-admin-stock-panel">
          <div className="zz-admin-panel-heading"><div><span className="zz-admin-kicker">STOCK HEALTH</span><h2>Needs attention</h2><p>Products at or below reorder level</p></div><Link to="/admin/inventory">Inventory ↗</Link><Link to="/admin/variant-inventory">Variant stock ↗</Link></div>
          {loading ? <div className="zz-admin-empty">Checking stock levels…</div> : lowStock.length === 0 ? (
            <div className="zz-admin-stock-clear"><span>✓</span><strong>All clear</strong><p>No low-stock products were reported by inventory.</p></div>
          ) : <>
            <div className="zz-admin-stock-count"><strong>{lowStock.length}</strong><span>items need a stock review</span></div>
            <div className="zz-admin-stock-list">{lowStock.slice(0, 5).map((item) => <div className="zz-admin-stock-row" key={item.product_id}><div><strong>{item.product_name}</strong><small>{item.brand || "Standard"}{item.unit ? ` · ${item.unit}` : ""}</small></div><span>{number(item.quantity)} left</span></div>)}</div>
            <Link to="/admin/inventory" className="zz-admin-panel-link">Review inventory →</Link>
          </>}
        </article>
      </section>

      <section className="zz-admin-bottom-grid">
        <article className="zz-admin-panel zz-admin-products-panel">
          <div className="zz-admin-panel-heading"><div><span className="zz-admin-kicker">PRODUCT PERFORMANCE</span><h2>Best sellers</h2><p>Ranked by quantity sold</p></div><Link to="/admin/analytics">View all ↗</Link></div>
          {loading ? <div className="zz-admin-empty">Loading product performance…</div> : topProducts.length ? <div className="zz-admin-best-list">{topProducts.map((product, index) => <div className="zz-admin-best-row" key={`${product.product_id}:${product.unit}`}><span className="zz-admin-rank">{String(index + 1).padStart(2, "0")}</span><div className="zz-admin-best-name"><strong>{product.product_name}</strong><small>{product.brand || "Zam Zam Traders"}</small></div><div className="zz-admin-best-value"><strong>{number(product.total_quantity_sold)}</strong><small>units sold</small></div></div>)}</div> : <div className="zz-admin-empty">No product sales have been recorded yet.</div>}
        </article>
        <article className="zz-admin-panel zz-admin-actions-panel">
          <div className="zz-admin-panel-heading"><div><span className="zz-admin-kicker">WORKSPACE</span><h2>Quick actions</h2><p>Jump straight into daily tasks</p></div></div>
          <div className="zz-admin-quick-actions">{quickActions.map((action) => <Link to={action.to} className="zz-admin-quick-action" key={action.title}><span className={`zz-admin-action-icon ${action.tone}`}>{action.icon}</span><span><strong>{action.title}</strong><small>{action.detail}</small></span><b>→</b></Link>)}</div>
        </article>
      </section>
    </main>
  );
}

export default AdminDashboard;
