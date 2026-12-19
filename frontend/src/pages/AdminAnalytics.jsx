import { downloadCsv, formatReportDate } from "../utils/reports";
import useReport from "../services/useReport";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

const PALETTE = ["#24513d", "#b99a60", "#78917d", "#d6b979", "#9cae9f", "#6c7f72", "#d5ddd3"];

function localDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function currency(value, compact = false) {
  const amount = Number(value || 0);
  return `₹${amount.toLocaleString("en-IN", {
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: compact ? 1 : 2,
  })}`;
}

function number(value) {
  return Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

function MetricCard({ label, value, note, icon, tone = "green" }) {
  return (
    <article className={`zz-metric-card ${tone}`}>
      <div className="zz-metric-top"><span>{label}</span><b aria-hidden="true">{icon}</b></div>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

function PanelHeading({ eyebrow, title, detail, action }) {
  return (
    <div className="zz-analytics-panel-heading">
      <div><span>{eyebrow}</span><h2>{title}</h2>{detail && <p>{detail}</p>}</div>
      {action}
    </div>
  );
}

function EmptyState({ children }) {
  return <div className="zz-analytics-empty">{children}</div>;
}

function AdminAnalytics() {
  const [today] = useState(() => new Date());
  const [from, setFrom] = useState(() => {
    const start = new Date(today);
    start.setDate(start.getDate() - 29);
    return localDate(start);
  });
  const [to, setTo] = useState(() => localDate(today));
  const { data, loading, error, lastUpdated, reload: loadAnalytics } = useReport("analytics/overview", from, to);
  const summary = data?.summary || {};
  const trend = useMemo(() => (data?.trend || []).map(item => ({
    ...item, order_value: Number(item.order_value || 0), label: formatReportDate(item.report_date),
  })).filter(item => item.label), [data]);
  const statusData = useMemo(() => (data?.statuses || []).map((item) => ({
    ...item, order_count: Number(item.order_count || 0), order_value: Number(item.order_value || 0),
  })), [data]);
  const categoryData = useMemo(() => (data?.categories || []).map((item) => ({
    ...item, sales_value: Number(item.sales_value || 0),
  })), [data]);
  const topProducts = data?.top_products || [];
  const stockAlerts = data?.stock_alerts || [];

  const exportReport = () => {
    if (!data) return;
    const rows = [
      ["Zam Zam Traders — Business Analytics"],
      ["Period", from, "to", to],
      [],
      ["Business metric", "Value"],
      ["Order value", summary.order_value],
      ["Orders", summary.order_count],
      ["Average order value", summary.average_order_value],
      ["Collected in period", summary.collected],
      ["Outstanding on period orders", summary.outstanding],
      ["Unique customers", summary.unique_customers],
      ["New customers", summary.new_customers],
      ["Returning customers", summary.returning_customers],
      ["Quotations", summary.quotation_count],
      ["Quotation value", summary.quotation_value],
      ["Pending quotations", summary.pending_quotations],
      ["Approved quotations", summary.approved_quotations],
      ["Rejected quotations", summary.rejected_quotations],
      ["Low-stock products", summary.low_stock_count],
      ["Out-of-stock products", summary.out_of_stock_count],
      [], ["Daily sales"], ["Date", "Orders", "Order value"],
      ...trend.map((item) => [item.report_date, item.order_count, item.order_value]),
      [], ["Payment methods"], ["Method", "Receipts", "Amount"],
      ...(data.payment_methods || []).map((item) => [item.payment_method, item.receipt_count, item.amount]),
      [], ["Top products"], ["Product", "Brand", "Unit", "Quantity sold", "Sales value"],
      ...topProducts.map((item) => [item.product_name, item.brand, item.unit, item.quantity_sold, item.sales_value]),
      [], ["Category performance"], ["Category", "Orders", "Sales value"],
      ...categoryData.map((item) => [item.category, item.order_count, item.sales_value]),
    ];
    downloadCsv(rows, `zamzam-analytics-${from}-to-${to}.csv`);
  };

  const presetRange = (days) => {
    const end = new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - (days - 1));
    setFrom(localDate(start));
    setTo(localDate(end));
  };

  return (
    <main className="zz-analytics-page">
      <header className="zz-analytics-hero">
        <div>
          <span className="zz-analytics-eyebrow">ZAM ZAM TRADERS · BUSINESS INTELLIGENCE</span>
          <h1>Business analytics</h1>
          <p>Review sales, collections and customers for the selected period, alongside current stock levels.</p>
        </div>
        <div className="zz-analytics-hero-mark" aria-hidden="true"><strong>ZZ</strong><span>INSIGHTS<br />&amp; ANALYTICS</span></div>
      </header>

      <section className="zz-analytics-toolbar" aria-label="Analytics filters">
        <div className="zz-analytics-period-buttons">
          <button type="button" onClick={() => presetRange(7)}>7 days</button>
          <button type="button" onClick={() => presetRange(30)}>30 days</button>
          <button type="button" onClick={() => presetRange(90)}>90 days</button>
        </div>
        <div className="zz-analytics-date-fields">
          <label>From <input type="date" value={from} max={to} onChange={(event) => setFrom(event.target.value)} /></label>
          <label>To <input type="date" value={to} min={from} max={localDate(today)} onChange={(event) => setTo(event.target.value)} /></label>
        </div>
        <div className="zz-analytics-toolbar-actions">
          <button type="button" className="zz-analytics-export" onClick={exportReport} disabled={!data}>↓ Export CSV</button>
          <button type="button" className="zz-analytics-refresh" disabled={!data} onClick={() => window.print()}>Print / Save PDF</button>
          <button type="button" className="zz-analytics-refresh" onClick={loadAnalytics} disabled={loading}>{loading ? "Refreshing…" : "↻ Refresh"}</button>
        </div>
      </section>

      <div className="zz-analytics-meta-row">
        <Link className="zz-analytics-text-link" to="/admin">← Dashboard</Link>
        <span>REPORTING PERIOD <strong>{from} — {to}</strong></span>
        {lastUpdated && <small>Last updated {lastUpdated.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</small>}
      </div>

      {error && <div className="zz-analytics-error" role="alert"><span>{error}</span><button type="button" onClick={loadAnalytics}>Try again</button></div>}
      {loading && !data ? <section className="zz-analytics-loading"><span className="zz-analytics-spinner" />Loading your business intelligence…</section> : data && <>
        <section className="zz-analytics-metrics" aria-label="Key performance indicators">
          <MetricCard label="Order value" value={currency(summary.order_value)} note="Non-cancelled orders created in period" icon="₹" />
          <MetricCard label="Orders" value={number(summary.order_count)} note={`${number(summary.pending_orders)} pending · ${number(summary.delivered_orders)} delivered`} icon="▤" tone="gold" />
          <MetricCard label="Collections" value={currency(summary.collected)} note={`${number(summary.receipt_count)} receipts recorded in period`} icon="↗" tone="sage" />
          <MetricCard label="Outstanding" value={currency(summary.outstanding)} note="Remaining balance on period orders" icon="◷" tone="rose" />
          <MetricCard label="Average order" value={currency(summary.average_order_value)} note="Average non-cancelled order value" icon="⌁" tone="gold" />
          <MetricCard label="Customers" value={number(summary.unique_customers)} note={`${number(summary.new_customers)} first-time customers in period`} icon="♙" tone="sage" />
          <MetricCard label="Quotation value" value={currency(summary.quotation_value)} note={`${number(summary.quotation_count)} quotations · ${number(summary.pending_quotations)} pending`} icon="▧" />
          <MetricCard label="Stock alerts" value={number(summary.low_stock_count)} note={`${number(summary.out_of_stock_count)} out of stock · ${number(summary.tracked_products)} tracked`} icon="⚑" tone="rose" />
        </section>

        <section className="zz-analytics-main-grid">
          <article className="zz-analytics-panel zz-analytics-trend-panel">
            <PanelHeading eyebrow="REVENUE MOVEMENT" title="Sales over time" detail="Order value and order count by day in the selected period." />
            {trend.length ? <div className="zz-analytics-chart zz-analytics-chart-tall"><ResponsiveContainer width="100%" height="100%"><AreaChart data={trend} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
              <defs><linearGradient id="zzAnalyticsRevenue" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#b99a60" stopOpacity={0.3} /><stop offset="95%" stopColor="#b99a60" stopOpacity={0.02} /></linearGradient></defs>
              <CartesianGrid stroke="#edf0e9" strokeDasharray="3 5" vertical={false} />
              <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#879187", fontSize: 11 }} minTickGap={22} />
              <YAxis axisLine={false} tickLine={false} width={65} tick={{ fill: "#879187", fontSize: 10 }} tickFormatter={(value) => currency(value, true)} />
              <Tooltip formatter={(value, name, item) => [currency(value), `Order value (${number(item.payload.order_count)} orders)`]} labelStyle={{ color: "#234332" }} contentStyle={{ border: "1px solid #e7ebe3", borderRadius: 12, boxShadow: "0 12px 30px rgba(30,55,38,.1)" }} />
              <Area type="monotone" dot={trend.length === 1} dataKey="order_value" stroke="#285b43" strokeWidth={2.5} fill="url(#zzAnalyticsRevenue)" activeDot={{ r: 5, fill: "#b99a60", stroke: "#fff", strokeWidth: 2 }} />
            </AreaChart></ResponsiveContainer></div> : <EmptyState>No orders were created in this date range.</EmptyState>}
          </article>

          <article className="zz-analytics-panel">
            <PanelHeading eyebrow="ORDER MIX" title="Order status" detail="Includes cancelled orders so the full status mix is visible." />
            {statusData.length ? <>
              <div className="zz-analytics-chart zz-analytics-donut"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={statusData} dataKey="order_count" nameKey="status" innerRadius="58%" outerRadius="82%" paddingAngle={3} stroke="none">{statusData.map((item, index) => <Cell key={item.status} fill={PALETTE[index % PALETTE.length]} />)}</Pie><Tooltip formatter={(value, name) => [number(value), name]} /></PieChart></ResponsiveContainer><div className="zz-analytics-donut-center"><strong>{number(statusData.reduce((sum, item) => sum + item.order_count, 0))}</strong><span>orders</span></div></div>
              <div className="zz-analytics-legend">{statusData.map((item, index) => <div key={item.status}><i style={{ background: PALETTE[index % PALETTE.length] }} /><span>{item.status}</span><strong>{number(item.order_count)}</strong></div>)}</div>
            </> : <EmptyState>No order status data available.</EmptyState>}
          </article>
        </section>

        <section className="zz-analytics-secondary-grid">
          <article className="zz-analytics-panel">
            <PanelHeading eyebrow="CATEGORY PERFORMANCE" title="Sales by category" detail="Category totals are calculated from recorded order line items." />
            {categoryData.length ? <div className="zz-analytics-chart zz-analytics-chart-medium"><ResponsiveContainer width="100%" height="100%"><BarChart data={categoryData} layout="vertical" margin={{ top: 4, right: 20, left: 8, bottom: 4 }}>
              <CartesianGrid stroke="#edf0e9" strokeDasharray="3 5" horizontal={false} />
              <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: "#879187", fontSize: 10 }} tickFormatter={(value) => currency(value, true)} />
              <YAxis type="category" dataKey="category" width={90} axisLine={false} tickLine={false} tick={{ fill: "#58675d", fontSize: 11 }} />
              <Tooltip formatter={(value) => [currency(value), "Sales value"]} />
              <Bar dataKey="sales_value" fill="#285b43" radius={[0, 6, 6, 0]} barSize={17} />
            </BarChart></ResponsiveContainer></div> : <EmptyState>No category sales are available.</EmptyState>}
          </article>

          <article className="zz-analytics-panel">
            <PanelHeading eyebrow="CUSTOMER & CASH FLOW" title="Collections snapshot" detail="Receipts recorded during the selected period." />
            <div className="zz-analytics-cash-highlight"><span>Collected</span><strong>{currency(summary.collected)}</strong><small>{number(summary.receipt_count)} payment receipts</small></div>
            <div className="zz-analytics-cash-row"><span>Orders with receipts</span><strong>{number(data.payment_summary?.orders_with_receipts)}</strong></div>
            {(data.payment_methods || []).map((item) => <div className="zz-analytics-cash-row" key={item.payment_method}><span>{item.payment_method || "Other"} · {number(item.receipt_count)} receipts</span><strong>{currency(item.amount)}</strong></div>)}
            <div className="zz-analytics-cash-row"><span>New customers</span><strong>{number(summary.new_customers)}</strong></div>
            <div className="zz-analytics-cash-row"><span>Returning customers</span><strong>{number(summary.returning_customers)}</strong></div>
            <div className="zz-analytics-cash-row"><span>Unique customers ordering</span><strong>{number(summary.unique_customers)}</strong></div>
            <Link to="/admin/payments" className="zz-analytics-text-link">Manage payments →</Link>
          </article>
        </section>

        <section className="zz-analytics-panel">
          <PanelHeading eyebrow="PRODUCT PERFORMANCE" title="Top-selling products" detail="Ranked by quantity sold in the selected period." action={<Link to="/admin/manage-products" className="zz-analytics-text-link">Manage products →</Link>} />
          {topProducts.length ? <div className="zz-analytics-table-wrap"><table className="zz-analytics-table"><thead><tr><th>Rank</th><th>Product</th><th>Brand</th><th>Quantity sold</th><th>Sales value</th></tr></thead><tbody>{topProducts.map((item, index) => <tr key={`${item.product_id}:${item.unit}`}><td><span className="zz-analytics-rank">{String(index + 1).padStart(2, "0")}</span></td><td><strong>{item.product_name}</strong></td><td>{item.brand || "—"}</td><td>{number(item.quantity_sold)} {item.unit || ""}</td><td><strong>{currency(item.sales_value)}</strong></td></tr>)}</tbody></table></div> : <EmptyState>No product sales are available in this period.</EmptyState>}
        </section>

        <section className="zz-analytics-panel">
          <PanelHeading eyebrow="INVENTORY HEALTH" title="Stock requiring attention" detail="Based on base-product stock and configured reorder levels." action={<Link to="/admin/inventory" className="zz-analytics-text-link">Open inventory →</Link>} />
          {stockAlerts.length ? <div className="zz-analytics-table-wrap"><table className="zz-analytics-table"><thead><tr><th>Product</th><th>Brand</th><th>Available</th><th>Reorder level</th><th>Condition</th></tr></thead><tbody>{stockAlerts.map((item) => { const out = Number(item.quantity) <= 0; return <tr key={`${item.product_id}:${item.unit}`}><td><strong>{item.product_name}</strong></td><td>{item.brand || "—"}</td><td>{number(item.quantity)} {item.unit || ""}</td><td>{number(item.reorder_level)} {item.unit || ""}</td><td><span className={`zz-stock-pill ${out ? "out" : "low"}`}>{out ? "Out of stock" : "Low stock"}</span></td></tr>; })}</tbody></table></div> : <EmptyState>All tracked base products are above their reorder levels.</EmptyState>}
          <p className="zz-analytics-footnote"><Link to="/admin/variant-inventory">Review variant stock separately →</Link></p>
        </section>

        <footer className="zz-analytics-disclaimer"><strong>How to read these figures</strong><p>{data.definitions?.order_value} {data.definitions?.collected} {data.definitions?.outstanding}</p><p>{data.definitions?.profit} Inventory figures: {data.definitions?.inventory}</p><Link to="/admin/reports">Open detailed financial reports →</Link></footer>
      </>}
    </main>
  );
}

export default AdminAnalytics;
