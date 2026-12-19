const router = require("express").Router();
const verifyAdmin = require("../middleware/authMiddleware");
const { validDate, query, orderFilter, recentPeriod, dailyOrders, dashboardFields, salesReport } = require("../reporting");

router.use(verifyAdmin);

router.get("/summary", async (req, res) => {
  const [summary] = await query(`SELECT COUNT(*) AS total_orders,
    COALESCE(SUM(total_amount),0) AS total_order_value,
    COUNT(CASE WHEN order_status='Pending' THEN 1 END) AS pending_orders,
    COUNT(CASE WHEN order_status='Confirmed' THEN 1 END) AS confirmed_orders,
    COUNT(CASE WHEN order_status='Processing' THEN 1 END) AS processing_orders,
    COUNT(CASE WHEN order_status='Delivered' THEN 1 END) AS delivered_orders
    FROM orders WHERE order_status <> 'Cancelled'`);
  res.json(summary);
});

router.get("/top-products", async (req, res) => {
  res.json(await query(`SELECT p.product_id, p.product_name, p.brand, COALESCE(pv.unit,p.unit) AS unit,
    SUM(oi.quantity) AS total_quantity_sold, SUM(oi.quantity * oi.price) AS total_sales
    FROM order_items oi JOIN products p ON p.product_id=oi.product_id
    JOIN orders o ON o.order_id=oi.order_id
    LEFT JOIN product_variants pv ON pv.variant_id=oi.variant_id
    WHERE o.order_status <> 'Cancelled'
    GROUP BY p.product_id,p.product_name,p.brand,COALESCE(pv.unit,p.unit)
    ORDER BY total_quantity_sold DESC, total_sales DESC,p.product_id LIMIT 10`));
});

router.get("/daily-sales", async (req, res) => {
  const requested = Number(req.query.days);
  const { from, to } = await recentPeriod([7, 30, 90].includes(requested) ? requested : 7);
  res.json((await dailyOrders(from, to, true)).map(dashboardFields));
});

const alerts = `SELECT p.product_id,p.product_name,p.brand,p.unit,i.quantity,i.reorder_level
  FROM inventory i JOIN products p ON p.product_id=i.product_id
  WHERE i.quantity <= i.reorder_level ORDER BY i.quantity ASC,p.product_name ASC`;

router.get("/low-stock", async (req, res) => res.json(await query(alerts)));
router.get("/product-count", async (req, res) => {
  const [count] = await query("SELECT COUNT(*) AS total_products FROM products");
  res.json(count);
});

router.get("/overview", async (req, res) => {
  const { from, to } = req.query.from === undefined && req.query.to === undefined
    ? await recentPeriod(30) : req.query;
  if (!validDate(from) || !validDate(to) || from > to) {
    return res.status(400).json({ message: "Choose a valid date range in YYYY-MM-DD format." });
  }

  const dates = [from, to];
  const [report, statuses, categories, [stock], stockAlerts, [customers], [quotations]] = await Promise.all([
    salesReport(from, to),
    query(`SELECT order_status AS status, COUNT(*) AS order_count, COALESCE(SUM(total_amount),0) AS order_value
      FROM orders WHERE created_at >= ? AND created_at < DATE_ADD(?, INTERVAL 1 DAY)
      GROUP BY order_status ORDER BY order_count DESC`, dates),
    query(`SELECT COALESCE(c.category_name,'Uncategorised') AS category,
      COUNT(DISTINCT o.order_id) AS order_count, COALESCE(SUM(oi.quantity*oi.price),0) AS sales_value
      FROM order_items oi JOIN orders o ON o.order_id=oi.order_id JOIN products p ON p.product_id=oi.product_id
      LEFT JOIN categories c ON c.category_id=p.category_id
      WHERE ${orderFilter} GROUP BY c.category_id,c.category_name ORDER BY sales_value DESC`, dates),
    query(`SELECT COUNT(*) AS tracked_products,
      COUNT(CASE WHEN quantity <= reorder_level THEN 1 END) AS low_stock_count,
      COUNT(CASE WHEN quantity <= 0 THEN 1 END) AS out_of_stock_count,
      COALESCE(SUM(quantity),0) AS total_units FROM inventory`),
    query(`${alerts} LIMIT 12`),
    query(`SELECT COUNT(DISTINCT NULLIF(TRIM(o.phone),'')) AS new_customers
      FROM orders o WHERE ${orderFilter}
      AND NOT EXISTS (SELECT 1 FROM orders older WHERE TRIM(older.phone)=TRIM(o.phone)
        AND older.order_status <> 'Cancelled' AND older.created_at < ?)`, [from, to, from]),
    query(`SELECT COUNT(*) AS quotation_count, COALESCE(SUM(subtotal),0) AS quotation_value,
      COUNT(CASE WHEN status='Pending' THEN 1 END) AS pending_quotations,
      COUNT(CASE WHEN status='Approved' THEN 1 END) AS approved_quotations,
      COUNT(CASE WHEN status='Rejected' THEN 1 END) AS rejected_quotations
      FROM quotations WHERE created_at >= ? AND created_at < DATE_ADD(?, INTERVAL 1 DAY)`, dates),
  ]);

  const { daily, summary, definitions, ...rest } = report;
  res.json({
    ...rest,
    summary: {
      ...summary, ...stock, ...customers, ...quotations,
      total_orders: summary.order_count, total_order_value: summary.order_value,
      returning_customers: Math.max(0, summary.unique_customers - customers.new_customers),
    },
    trend: daily.map(row => ({ ...row, ...dashboardFields(row) })),
    statuses, categories, stock_alerts: stockAlerts, quotation_summary: quotations,
    definitions: {
      ...definitions, total_order_value: definitions.order_value, total_sales: definitions.order_value,
      payments: definitions.collected,
      quotation_value: "Quotation subtotals created during the selected period.",
      inventory: "Current base-product stock. Variant inventory is managed separately.",
    },
  });
});

module.exports = router;
