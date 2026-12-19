const db = require("./db");

function validDate(value) {
  if (typeof value !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

async function query(sql, params = []) {
  const [rows] = await db.promise().query(sql, params);
  return rows;
}

const orderFilter = "o.order_status <> 'Cancelled' AND o.created_at >= ? AND o.created_at < DATE_ADD(?, INTERVAL 1 DAY)";
const paymentFilter = "pr.received_at >= ? AND pr.received_at < DATE_ADD(?, INTERVAL 1 DAY)";

async function recentPeriod(days) {
  const [{ today }] = await query("SELECT CURDATE() AS today");
  const start = new Date(`${today}T00:00:00Z`);
  start.setUTCDate(start.getUTCDate() - days + 1);
  return { from: start.toISOString().slice(0, 10), to: today };
}

// Group the exact expression selected. mysql2 returns DATE as a calendar
// string so the client never needs to guess the database time zone.
async function dailyOrders(from, to, fill = false) {
  const rows = await query(`SELECT DATE(o.created_at) AS report_date, COUNT(*) AS order_count,
    COALESCE(SUM(o.total_amount), 0) AS order_value
    FROM orders o WHERE ${orderFilter}
    GROUP BY DATE(o.created_at) ORDER BY report_date`, [from, to]);
  if (!fill) return rows;
  const byDate = new Map(rows.map(row => [row.report_date, row]));
  const result = [];
  for (let t = Date.parse(from); t <= Date.parse(to); t += 86400000) {
    const report_date = new Date(t).toISOString().slice(0, 10);
    result.push(byDate.get(report_date) || { report_date, order_count: 0, order_value: 0 });
  }
  return result;
}

function dashboardFields(row) {
  return { sales_date: row.report_date, total_orders: row.order_count, total_sales: row.order_value };
}

async function salesReport(from, to) {
  const dates = [from, to];
  const [orders, payments, daily, topProducts, methods] = await Promise.all([
    query(`SELECT COUNT(*) AS order_count, COALESCE(SUM(o.total_amount),0) AS order_value,
      COALESCE(AVG(o.total_amount),0) AS average_order_value,
      COUNT(DISTINCT NULLIF(TRIM(o.phone),'')) AS unique_customers,
      COUNT(CASE WHEN o.order_status='Pending' THEN 1 END) AS pending_orders,
      COUNT(CASE WHEN o.order_status='Confirmed' THEN 1 END) AS confirmed_orders,
      COUNT(CASE WHEN o.order_status='Processing' THEN 1 END) AS processing_orders,
      COUNT(CASE WHEN o.order_status='Delivered' THEN 1 END) AS delivered_orders,
      COALESCE(SUM(GREATEST(o.total_amount - COALESCE(p.paid_amount,0),0)),0) AS outstanding,
      COALESCE(SUM(COALESCE(p.paid_amount,0)),0) AS receipts_against_period_orders
      FROM orders o LEFT JOIN (SELECT order_id, SUM(amount) AS paid_amount FROM payment_records GROUP BY order_id) p ON p.order_id=o.order_id
      WHERE ${orderFilter}`, dates),
    query(`SELECT COALESCE(SUM(pr.amount),0) AS collected, COUNT(*) AS receipt_count,
      COUNT(DISTINCT pr.order_id) AS orders_with_receipts
      FROM payment_records pr WHERE ${paymentFilter}`, dates),
    dailyOrders(from, to),
    query(`SELECT p.product_id, p.product_name, p.brand, COALESCE(pv.unit,p.unit) AS unit,
      SUM(oi.quantity) AS quantity_sold, SUM(oi.quantity * oi.price) AS sales_value
      FROM order_items oi JOIN orders o ON o.order_id=oi.order_id JOIN products p ON p.product_id=oi.product_id
      LEFT JOIN product_variants pv ON pv.variant_id=oi.variant_id
      WHERE ${orderFilter} GROUP BY p.product_id,p.product_name,p.brand,COALESCE(pv.unit,p.unit)
      ORDER BY quantity_sold DESC,sales_value DESC,p.product_id LIMIT 10`, dates),
    query(`SELECT pr.payment_method, COUNT(*) AS receipt_count, COALESCE(SUM(pr.amount),0) AS amount
      FROM payment_records pr WHERE ${paymentFilter} GROUP BY pr.payment_method ORDER BY amount DESC`, dates),
  ]);
  return {
    period: { from, to },
    summary: { ...orders[0], ...payments[0] },
    daily,
    top_products: topProducts,
    payment_summary: payments[0],
    payment_methods: methods,
    definitions: {
      order_value: "Non-cancelled order totals for orders created in the selected period.",
      collected: "Receipts recorded in the selected period, regardless of the original order date.",
      outstanding: "Remaining balance on non-cancelled orders created in the selected period, using all receipts recorded against those orders.",
      profit: "Profit is unavailable because purchase costs and operating expenses are not recorded.",
    },
  };
}

module.exports = { validDate, query, orderFilter, recentPeriod, dailyOrders, dashboardFields, salesReport };
