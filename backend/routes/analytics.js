const express = require("express");
const router = express.Router();
const db = require("../db");
const verifyAdmin = require("../middleware/authMiddleware");

function queryRows(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (error, rows) => {
      if (error) return reject(error);
      resolve(rows);
    });
  });
}

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function sendAnalyticsError(res, label, error) {
  console.error(label, error.message);
  return res.status(500).json({ message: "Unable to load analytics information." });
}

// GET /api/analytics/summary
router.get("/summary", verifyAdmin, async (req, res) => {
  try {
    const rows = await queryRows(
      "SELECT COUNT(*) AS total_orders, " +
      "COALESCE(SUM(total_amount), 0) AS total_order_value, " +
      "COALESCE(SUM(CASE WHEN order_status = 'Pending' THEN 1 ELSE 0 END), 0) AS pending_orders, " +
      "COALESCE(SUM(CASE WHEN order_status = 'Confirmed' THEN 1 ELSE 0 END), 0) AS confirmed_orders, " +
      "COALESCE(SUM(CASE WHEN order_status = 'Delivered' THEN 1 ELSE 0 END), 0) AS delivered_orders " +
      "FROM orders WHERE order_status <> 'Cancelled'"
    );
    res.json(rows[0]);
  } catch (error) {
    sendAnalyticsError(res, "Analytics summary error:", error);
  }
});

// GET /api/analytics/top-products
router.get("/top-products", verifyAdmin, async (req, res) => {
  try {
    const rows = await queryRows(
      "SELECT p.product_id, p.product_name, p.brand, p.unit, " +
      "SUM(oi.quantity) AS total_quantity_sold, " +
      "SUM(oi.quantity * oi.price) AS total_sales " +
      "FROM order_items oi JOIN products p ON p.product_id = oi.product_id " +
      "JOIN orders o ON o.order_id = oi.order_id " +
      "WHERE o.order_status <> 'Cancelled' " +
      "GROUP BY p.product_id, p.product_name, p.brand, p.unit " +
      "ORDER BY total_quantity_sold DESC, total_sales DESC LIMIT 10"
    );
    res.json(rows);
  } catch (error) {
    sendAnalyticsError(res, "Top products error:", error);
  }
});

// GET /api/analytics/daily-sales?days=7|30|90
router.get("/daily-sales", verifyAdmin, async (req, res) => {
  const requestedDays = Number(req.query.days || 7);
  const days = [7, 30, 90].includes(requestedDays) ? requestedDays : 7;

  try {
    const rows = await queryRows(
      "SELECT DATE(o.created_at) AS sales_date, " +
      "COUNT(DISTINCT o.order_id) AS total_orders, " +
      "COALESCE(SUM(oi.quantity * oi.price), 0) AS total_sales " +
      "FROM orders o LEFT JOIN order_items oi ON oi.order_id = o.order_id " +
      "WHERE o.order_status <> 'Cancelled' " +
      "AND o.created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY) " +
      "AND o.created_at < DATE_ADD(CURDATE(), INTERVAL 1 DAY) " +
      "GROUP BY DATE(o.created_at) ORDER BY sales_date ASC",
      [days - 1]
    );
    res.json(rows);
  } catch (error) {
    sendAnalyticsError(res, "Daily sales error:", error);
  }
});

// GET /api/analytics/low-stock
router.get("/low-stock", verifyAdmin, async (req, res) => {
  try {
    const rows = await queryRows(
      "SELECT p.product_id, p.product_name, p.brand, p.unit, i.quantity, i.reorder_level " +
      "FROM inventory i JOIN products p ON p.product_id = i.product_id " +
      "WHERE i.quantity <= i.reorder_level " +
      "ORDER BY i.quantity ASC, p.product_name ASC"
    );
    res.json(rows);
  } catch (error) {
    sendAnalyticsError(res, "Low stock analytics error:", error);
  }
});

// GET /api/analytics/product-count
router.get("/product-count", verifyAdmin, async (req, res) => {
  try {
    const rows = await queryRows("SELECT COUNT(*) AS total_products FROM products");
    res.json(rows[0]);
  } catch (error) {
    sendAnalyticsError(res, "Product count error:", error);
  }
});

// GET /api/analytics/overview?from=YYYY-MM-DD&to=YYYY-MM-DD
// Uses tables and columns already referenced by this project.
router.get("/overview", verifyAdmin, async (req, res) => {
  const today = new Date();
  const toDefault = today.toISOString().slice(0, 10);
  const fromDate = new Date(today);
  fromDate.setUTCDate(fromDate.getUTCDate() - 29);
  const fromDefault = fromDate.toISOString().slice(0, 10);
  const from = req.query.from || fromDefault;
  const to = req.query.to || toDefault;

  if (!isValidDate(from) || !isValidDate(to) || from > to) {
    return res.status(400).json({
      message: "Provide a valid date range using YYYY-MM-DD."
    });
  }

  const orderWhere = "o.created_at >= ? AND o.created_at < DATE_ADD(?, INTERVAL 1 DAY)";
  const activeOrderWhere = orderWhere + " AND o.order_status <> 'Cancelled'";
  const dateParams = [from, to];

  try {
    const [
      summaryRows,
      trend,
      statuses,
      categories,
      topProducts,
      inventoryRows,
      stockAlerts,
      quotationRows,
      customerRows
    ] = await Promise.all([
      queryRows(
        "SELECT COUNT(*) AS total_orders, " +
        "COALESCE(SUM(o.total_amount), 0) AS total_order_value, " +
        "COALESCE(AVG(o.total_amount), 0) AS average_order_value, " +
        "COUNT(DISTINCT o.phone) AS unique_customers, " +
        "COALESCE(SUM(CASE WHEN o.order_status = 'Pending' THEN 1 ELSE 0 END), 0) AS pending_orders, " +
        "COALESCE(SUM(CASE WHEN o.order_status = 'Confirmed' THEN 1 ELSE 0 END), 0) AS confirmed_orders, " +
        "COALESCE(SUM(CASE WHEN o.order_status = 'Processing' THEN 1 ELSE 0 END), 0) AS processing_orders, " +
        "COALESCE(SUM(CASE WHEN o.order_status = 'Delivered' THEN 1 ELSE 0 END), 0) AS delivered_orders " +
        "FROM orders o WHERE " + activeOrderWhere,
        dateParams
      ),
      queryRows(
        "SELECT DATE(o.created_at) AS sales_date, COUNT(DISTINCT o.order_id) AS total_orders, " +
        "COALESCE(SUM(oi.quantity * oi.price), 0) AS total_sales " +
        "FROM orders o LEFT JOIN order_items oi ON oi.order_id = o.order_id " +
        "WHERE " + activeOrderWhere + " GROUP BY DATE(o.created_at) ORDER BY sales_date ASC",
        dateParams
      ),
      queryRows(
        "SELECT o.order_status AS status, COUNT(*) AS order_count, " +
        "COALESCE(SUM(o.total_amount), 0) AS order_value " +
        "FROM orders o WHERE " + orderWhere +
        " GROUP BY o.order_status ORDER BY order_count DESC",
        dateParams
      ),
      queryRows(
        "SELECT COALESCE(c.category_name, 'Uncategorised') AS category, " +
        "COUNT(DISTINCT o.order_id) AS order_count, " +
        "COALESCE(SUM(oi.quantity * oi.price), 0) AS sales_value " +
        "FROM order_items oi JOIN orders o ON o.order_id = oi.order_id " +
        "JOIN products p ON p.product_id = oi.product_id " +
        "LEFT JOIN categories c ON c.category_id = p.category_id " +
        "WHERE " + activeOrderWhere +
        " GROUP BY c.category_id, c.category_name ORDER BY sales_value DESC",
        dateParams
      ),
      queryRows(
        "SELECT p.product_id, p.product_name, p.brand, p.unit, " +
        "SUM(oi.quantity) AS quantity_sold, SUM(oi.quantity * oi.price) AS sales_value " +
        "FROM order_items oi JOIN orders o ON o.order_id = oi.order_id " +
        "JOIN products p ON p.product_id = oi.product_id " +
        "WHERE " + activeOrderWhere +
        " GROUP BY p.product_id, p.product_name, p.brand, p.unit " +
        "ORDER BY quantity_sold DESC, sales_value DESC LIMIT 10",
        dateParams
      ),
      queryRows(
        "SELECT COUNT(*) AS tracked_products, " +
        "COALESCE(SUM(CASE WHEN quantity <= reorder_level THEN 1 ELSE 0 END), 0) AS low_stock_count, " +
        "COALESCE(SUM(CASE WHEN quantity <= 0 THEN 1 ELSE 0 END), 0) AS out_of_stock_count, " +
        "COALESCE(SUM(quantity), 0) AS total_units FROM inventory"
      ),
      queryRows(
        "SELECT p.product_id, p.product_name, p.brand, p.unit, i.quantity, i.reorder_level " +
        "FROM inventory i JOIN products p ON p.product_id = i.product_id " +
        "WHERE i.quantity <= i.reorder_level " +
        "ORDER BY i.quantity ASC, p.product_name ASC LIMIT 12"
      ),
      queryRows(
        "SELECT COUNT(*) AS quotation_count, COALESCE(SUM(q.subtotal), 0) AS quotation_value, " +
        "COALESCE(SUM(CASE WHEN q.status = 'Pending' THEN 1 ELSE 0 END), 0) AS pending_quotations, " +
        "COALESCE(SUM(CASE WHEN q.status = 'Approved' THEN 1 ELSE 0 END), 0) AS approved_quotations, " +
        "COALESCE(SUM(CASE WHEN q.status = 'Rejected' THEN 1 ELSE 0 END), 0) AS rejected_quotations " +
        "FROM quotations q WHERE q.created_at >= ? AND q.created_at < DATE_ADD(?, INTERVAL 1 DAY)",
        dateParams
      ),
      queryRows(
        "SELECT COUNT(DISTINCT current.phone) AS new_customers " +
        "FROM orders current WHERE current.created_at >= ? " +
        "AND current.created_at < DATE_ADD(?, INTERVAL 1 DAY) " +
        "AND current.phone IS NOT NULL AND current.phone <> '' " +
        "AND NOT EXISTS (SELECT 1 FROM orders earlier " +
        "WHERE earlier.phone = current.phone AND earlier.created_at < ?)",
        [from, to, from]
      )
    ]);

    const summary = summaryRows[0] || {};
    const inventory = inventoryRows[0] || {};
    const quotationSummary = quotationRows[0] || {};

    res.json({
      period: { from, to },
      summary: {
        ...summary,
        new_customers: customerRows[0]?.new_customers || 0,
        tracked_products: inventory.tracked_products || 0,
        low_stock_count: inventory.low_stock_count || 0,
        out_of_stock_count: inventory.out_of_stock_count || 0,
        total_units: inventory.total_units || 0,
        quotation_count: quotationSummary.quotation_count || 0,
        quotation_value: quotationSummary.quotation_value || 0,
        pending_quotations: quotationSummary.pending_quotations || 0,
        approved_quotations: quotationSummary.approved_quotations || 0,
        rejected_quotations: quotationSummary.rejected_quotations || 0
      },
      trend,
      statuses,
      categories,
      top_products: topProducts,
      stock_alerts: stockAlerts,
      quotation_summary: quotationSummary,
      definitions: {
        total_order_value: "Non-cancelled order totals created during the selected period.",
        total_sales: "Sum of order item quantities multiplied by their recorded prices.",
        inventory: "Current inventory totals, not historical inventory snapshots.",
        quotation_value: "Quotation subtotals created during the selected period.",
        profit: "Not calculated because purchase costs and operating expenses are not available in the current project schema.",
        payments: "Not included because this repository has no payment-records table or payment collection endpoint."
      }
    });
  } catch (error) {
    sendAnalyticsError(res, "Business analytics overview error:", error);
  }
});

module.exports = router;
