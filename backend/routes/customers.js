const express = require("express");
const router = express.Router();
const db = require("../db");
const verifyAdmin = require("../middleware/authMiddleware");

// Customer directory derived from existing order records.
// No customer table or schema change is required.
router.get("/", verifyAdmin, (req, res) => {
  const sql = `
    SELECT
      MAX(customer_name) AS customer_name,
      phone,
      COUNT(*) AS total_orders,
      SUM(CASE WHEN order_status <> 'Cancelled' THEN 1 ELSE 0 END) AS active_orders,
      SUM(CASE WHEN order_status <> 'Cancelled' THEN total_amount ELSE 0 END) AS total_spent,
      MAX(created_at) AS last_order_date
    FROM orders
    WHERE phone IS NOT NULL AND TRIM(phone) <> ''
    GROUP BY phone
    ORDER BY last_order_date DESC
  `;

  db.query(sql, (error, rows) => {
    if (error) {
      console.error("Fetch customers error:", error.message);
      return res.status(500).json({ message: "Unable to load customer records." });
    }
    res.json(rows);
  });
});

module.exports = router;
