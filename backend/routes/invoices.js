const express = require("express");
const router = express.Router();
const db = require("../db");
const verifyAdmin = require("../middleware/authMiddleware");

const { hundredths } = require("../amounts");
const { transaction, RequestError } = require("../transaction");
const validId = (value) => ["string", "number"].includes(typeof value) && Number.isSafeInteger(Number(value)) && Number(value) > 0;

// List saved invoice records. The payload is a point-in-time snapshot.
router.get("/", verifyAdmin, (req, res) => {
  db.query(
    `SELECT invoice_id, invoice_number, order_id, customer_name, customer_phone,
            invoice_total, invoice_date, created_at
     FROM invoices ORDER BY created_at DESC, invoice_id DESC LIMIT 200`,
    (error, rows) => {
      if (error) {
        console.error("List invoices error:", error.message);
        return res.status(500).json({ message: "Unable to load invoice history. Apply the invoices migration first." });
      }
      res.json(rows);
    }
  );
});

// Save an immutable invoice snapshot. One invoice is allowed per order.
router.post("/", verifyAdmin, async (req, res) => {
  const { invoice_number, order_id, customer_name, invoice_total, snapshot } = req.body || {};
  if (!validId(order_id) || typeof invoice_number !== "string" || !/^ZZT\/[0-9]{2}-[0-9]{2}\/[0-9]{5,10}$/.test(invoice_number) ||
      typeof customer_name !== "string" || !customer_name.trim() || hundredths(invoice_total) === null ||
      !snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) {
    return res.status(400).json({ message: "Invalid invoice data." });
  }

  const result = await transaction(async connection => {
    const [[order]] = await connection.query("SELECT order_status,customer_name,phone FROM orders WHERE order_id=? FOR UPDATE", [Number(order_id)]);
    if (!order) throw new RequestError(404, "Order not found.");
    if (order.order_status === "Cancelled") throw new RequestError(409, "Cancelled orders cannot be invoiced.");
    const [[saved]] = await connection.query(
      "SELECT invoice_id,invoice_number,order_id FROM invoices WHERE order_id=? OR invoice_number=? LIMIT 1",
      [Number(order_id), invoice_number]);
    if (saved) {
      if (Number(saved.order_id) !== Number(order_id)) throw new RequestError(409, "That invoice number is already in use.");
      return { already_exists: true, invoice: saved, message: "An invoice is already saved for this order." };
    }
    const [insert] = await connection.query(
      `INSERT INTO invoices (invoice_number,order_id,customer_name,customer_phone,invoice_total,invoice_date,snapshot_json,created_by)
       VALUES (?,?,?,?,?,NOW(),?,?)`,
      [invoice_number, Number(order_id), order.customer_name, order.phone, Number(invoice_total), JSON.stringify(snapshot), req.admin.adminId]);
    return { message: "Invoice saved successfully.", invoice: { invoice_id: insert.insertId, invoice_number, order_id: Number(order_id) } };
  });
  res.status(result.already_exists ? 200 : 201).json(result);
});

module.exports = router;
