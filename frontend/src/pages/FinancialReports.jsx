import { downloadCsv, formatReportDate } from "../utils/reports";
import useReport from "../services/useReport";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import "./FinancialReports.css";

const today = new Date();
const dateInput = (date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
const defaultFrom = new Date(today); defaultFrom.setDate(defaultFrom.getDate()-364);
const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function FinancialReports() {
  const [from, setFrom] = useState(dateInput(defaultFrom));
  const [to, setTo] = useState(dateInput(today));
  const { data: report, loading, error, reload: load } = useReport("financial-reports/summary", from, to);
  const summary = report?.summary || {};
  const chartData = useMemo(() => (report?.daily || []).map((row) => ({ ...row, label: formatReportDate(row.report_date), order_value: Number(row.order_value) || 0 })).filter((row) => row.label), [report]);

  function exportCsv() {
    if (!report) return;
    const rows = [
      ["Zam Zam Traders - Financial Report"], ["From", from, "To", to], [],
      ["Metric", "Value"], ["Non-cancelled order value", summary.order_value || 0], ["Receipts collected in period", summary.collected || 0], ["Outstanding on period orders", summary.outstanding || 0], ["Orders", summary.order_count || 0], ["Receipt count", summary.receipt_count || 0], [],
      ["Daily sales", "Orders", "Order value"], ...(report.daily || []).map((r) => [r.report_date, r.order_count, r.order_value]), [],
      ["Top products", "Brand", "Unit", "Quantity sold", "Sales value"], ...(report.top_products || []).map((p) => [p.product_name, p.brand || "", p.unit, p.quantity_sold, p.sales_value]), [],
      ["Payment methods", "Receipts", "Collected"], ...(report.payment_methods || []).map((p) => [p.payment_method, p.receipt_count, p.amount]),
    ];
    downloadCsv(rows, `zamzam-financial-report-${from}-to-${to}.csv`);
  }

  return <main className="financial-page">
    <section className="financial-hero"><div><span className="financial-kicker">ZAM ZAM TRADERS · FINANCE & PERFORMANCE</span><h1>Financial reports</h1><p>Review order value, customer receipts and outstanding balances from {from} to {to}.</p></div><div className="financial-seal"><small>BUSINESS REPORTS</small><strong>ZZ</strong><span>FINANCE DESK</span></div></section>
    <section className="financial-toolbar"><div><label>From<input type="date" value={from} max={to} onChange={(e)=>setFrom(e.target.value)}/></label><label>To<input type="date" value={to} min={from} max={dateInput(today)} onChange={(e)=>setTo(e.target.value)}/></label></div><div className="financial-actions"><button onClick={load} disabled={loading}>{loading ? "Loading…" : "↻ Refresh"}</button><button onClick={exportCsv} disabled={!report}>Export CSV</button><button onClick={()=>window.print()} disabled={!report}>Print / Save PDF</button><Link to="/admin">Dashboard</Link></div></section>
    {error && <div className="financial-error" role="alert">{error}</div>}
    {loading && !report ? <section className="financial-panel">Loading your financial report…</section> : report && <>
      <section className="financial-stats">
        <article><span>Order value</span><strong>{money(summary.order_value)}</strong><small>Non-cancelled orders created in period</small></article>
        <article><span>Amount collected</span><strong>{money(summary.collected)}</strong><small>Receipts recorded in period</small></article>
        <article><span>Outstanding balance</span><strong>{money(summary.outstanding)}</strong><small>Balance on orders created in period</small></article>
        <article><span>Orders / receipts</span><strong>{Number(summary.order_count||0)} / {Number(summary.receipt_count||0)}</strong><small>Activity counts for selected period</small></article>
      </section>
      <section className="financial-grid">
        <article className="financial-panel financial-chart-panel"><div className="financial-panel-title"><div><span className="financial-kicker">ORDER PERFORMANCE</span><h2>Daily order value</h2><p>Based on order creation date, excluding cancelled orders.</p></div></div>{chartData.length ? <div className="financial-chart"><ResponsiveContainer width="100%" height={300}><AreaChart data={chartData}><defs><linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#b99a55" stopOpacity={0.35}/><stop offset="95%" stopColor="#b99a55" stopOpacity={0.02}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke="#e9eee8"/><XAxis dataKey="label"/><YAxis tickFormatter={(v)=>`₹${Number(v).toLocaleString("en-IN")}`}/><Tooltip formatter={(v)=>[money(v),"Order value"]}/><Area type="monotone" dot={chartData.length === 1} dataKey="order_value" stroke="#1d503b" fill="url(#salesFill)" strokeWidth={3}/></AreaChart></ResponsiveContainer></div> : <p className="financial-empty">No orders in this date range.</p>}</article>
        <article className="financial-panel"><span className="financial-kicker">COLLECTION MIX</span><h2>Receipts by method</h2><p>Payments received during the selected period.</p>{report.payment_methods?.length ? <div className="financial-method-list">{report.payment_methods.map((m)=><div key={m.payment_method}><span>{m.payment_method}<small>{m.receipt_count} receipt(s)</small></span><strong>{money(m.amount)}</strong></div>)}</div> : <p className="financial-empty">No receipts recorded in this period.</p>}</article>
      </section>
      <section className="financial-panel"><span className="financial-kicker">PRODUCT PERFORMANCE</span><h2>Top-selling products</h2><p>Ranked by quantity sold in orders created during the selected period.</p>{report.top_products?.length ? <div className="financial-table-wrap"><table className="financial-table"><thead><tr><th>Product</th><th>Brand</th><th>Quantity sold</th><th>Sales value</th></tr></thead><tbody>{report.top_products.map((p)=><tr key={`${p.product_id}:${p.unit}`}><td>{p.product_name}</td><td>{p.brand || "—"}</td><td>{Number(p.quantity_sold)} {p.unit || ""}</td><td>{money(p.sales_value)}</td></tr>)}</tbody></table></div> : <p className="financial-empty">No product sales found for this period.</p>}</section>
      <section className="financial-note"><strong>How to read this report</strong><ul><li>Order value is the total of non-cancelled orders created in the selected period.</li><li>Collected is based on receipt dates in the selected period, even if the original order is older.</li><li>Outstanding is calculated for orders created in the selected period, subtracting all receipts recorded against those orders.</li><li><strong>Profit is not shown:</strong> the current database does not record purchase costs or operating expenses. Add verified cost and expense records before calculating profit.</li></ul></section>
    </>}
  </main>;
}
