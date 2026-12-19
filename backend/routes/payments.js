const express = require("express");
const router = express.Router();
const db = require("../db");
const { transaction, RequestError } = require("../transaction");
const { hundredths } = require("../amounts");
const verifyAdmin = require("../middleware/authMiddleware");

// Payment ledger for existing orders. Amounts are recorded as receipts; the
// order's original total and status are never overwritten by this module.
router.get("/summary", verifyAdmin, (req, res) => {
  const sql = `
    SELECT
      COALESCE(SUM(CASE WHEN o.order_status <> 'Cancelled' THEN o.total_amount ELSE 0 END), 0) AS order_value,
      COALESCE(SUM(CASE WHEN o.order_status <> 'Cancelled' THEN COALESCE(p.paid_amount, 0) ELSE 0 END), 0) AS collected,
      COALESCE(SUM(CASE WHEN o.order_status <> 'Cancelled' THEN GREATEST(o.total_amount - COALESCE(p.paid_amount, 0), 0) ELSE 0 END), 0) AS outstanding,
      COUNT(DISTINCT CASE WHEN o.order_status <> 'Cancelled' AND COALESCE(p.paid_amount, 0) > 0 THEN o.order_id END) AS orders_with_payments
    FROM orders o
    LEFT JOIN (SELECT order_id, SUM(amount) AS paid_amount FROM payment_records GROUP BY order_id) p ON p.order_id = o.order_id
  `;
  db.query(sql, (error, rows) => {
    if (error) {
      console.error("Payment summary error:", error.message);
      return res.status(500).json({ message: "Unable to load payment summary. Apply the payment-ledger database migration first." });
    }
    res.json(rows[0]);
  });
});

router.get("/", verifyAdmin, (req, res) => {
  const sql = `
    SELECT o.order_id, o.customer_name, o.phone, o.total_amount, o.order_status, o.created_at,
      COALESCE(p.paid_amount, 0) AS paid_amount,
      GREATEST(o.total_amount - COALESCE(p.paid_amount, 0), 0) AS balance_due,
      CASE
        WHEN COALESCE(p.paid_amount, 0) <= 0 THEN 'Unpaid'
        WHEN COALESCE(p.paid_amount, 0) < o.total_amount THEN 'Partially paid'
        ELSE 'Paid'
      END AS payment_status
    FROM orders o
    LEFT JOIN (SELECT order_id, SUM(amount) AS paid_amount FROM payment_records GROUP BY order_id) p ON p.order_id = o.order_id
    WHERE o.order_status <> 'Cancelled'
    ORDER BY o.created_at DESC, o.order_id DESC
  `;
  db.query(sql, (error, rows) => {
    if (error) {
      console.error("Payment orders error:", error.message);
      return res.status(500).json({ message: "Unable to load payment records. Apply the payment-ledger database migration first." });
    }
    res.json(rows);
  });
});

router.get("/history", verifyAdmin, (req, res) => {
  const sql = `SELECT payment_id, order_id, amount, payment_method, reference, notes, received_at FROM payment_records ORDER BY received_at DESC, payment_id DESC LIMIT 500`;
  db.query(sql, (error, rows) => {
    if (error) {
      console.error("Payment history error:", error.message);
      return res.status(500).json({ message: "Unable to load payment history." });
    }
    res.json(rows);
  });
});

router.post("/:orderId", verifyAdmin, async (req, res) => {
  const orderId = Number(req.params.orderId);
  const amount = hundredths(req.body?.amount);
  const method = String(req.body?.payment_method || "").trim();
  const reference = String(req.body?.reference || "").trim().slice(0, 120);
  const notes = String(req.body?.notes || "").trim().slice(0, 500);
  const allowedMethods = ["Cash", "UPI", "Bank transfer", "Card", "Cheque", "Other"];

  if (!Number.isSafeInteger(orderId) || orderId <= 0) return res.status(400).json({ message: "Invalid order ID." });
  if (amount === null || amount <= 0) return res.status(400).json({ message: "Enter a valid payment amount greater than zero (up to 2 decimal places)." });
  if (!allowedMethods.includes(method)) return res.status(400).json({ message: "Choose a valid payment method." });

  const result = await transaction(async connection => {
    const [[order]] = await connection.query(
      "SELECT order_status,total_amount FROM orders WHERE order_id=? FOR UPDATE", [orderId]);
    if (!order) throw new RequestError(404, "Order not found.");
    if (order.order_status === "Cancelled") throw new RequestError(400, "Payments cannot be recorded against cancelled orders.");
    const [[receipts]] = await connection.query(
      "SELECT COALESCE(SUM(amount),0) AS paid FROM payment_records WHERE order_id=?", [orderId]);
    const balance = hundredths(order.total_amount) - hundredths(receipts.paid);
    if (amount > balance) throw new RequestError(400, `Payment exceeds the remaining balance of ₹${(Math.max(balance, 0) / 100).toFixed(2)}.`);
    const [payment] = await connection.query(
      "INSERT INTO payment_records (order_id,amount,payment_method,reference,notes) VALUES (?,?,?,?,?)",
      [orderId, amount / 100, method, reference || null, notes || null]);
    return { payment_id: payment.insertId, balance_due: (balance - amount) / 100 };
  });
  res.status(201).json({ ...result, message: "Payment recorded successfully.", order_id: orderId, amount: amount / 100 });
});

module.exports = router;
