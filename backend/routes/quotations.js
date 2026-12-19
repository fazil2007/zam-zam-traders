const express = require("express");
const router = express.Router();

const db = require("../db");
const verifyAdmin = require("../middleware/authMiddleware");

// Generate a quotation reference
function generateQuotationNumber() {
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.floor(1000 + Math.random() * 9000);

  return `ZZT-Q-${timestamp}-${random}`;
}

const { hundredths } = require("../amounts");
const { RequestError } = require("../transaction");

router.post("/", async (req, res) => {
  const { customer_name, customer_phone, customer_address = "", items } = req.body || {};
  if (typeof customer_name !== "string" || !customer_name.trim() || customer_name.trim().length > 150 ||
      typeof customer_phone !== "string" || !/^[0-9+()\s-]{7,20}$/.test(customer_phone.trim()) ||
      typeof customer_address !== "string" || customer_address.length > 1000 ||
      !Array.isArray(items) || !items.length || items.length > 100) {
    throw new RequestError(400, "Enter a customer name, phone, address and 1 to 100 items.");
  }
  const ids = items.map(item => Number(item?.product_id));
  if (ids.some(id => !Number.isSafeInteger(id) || id <= 0)) throw new RequestError(400, "Invalid product ID.");
  const [rows] = await db.promise().query(`SELECT p.product_id,p.product_name,p.brand,
    v.variant_id,v.variant_name,v.variant_value,COALESCE(v.price,p.price) AS price,
    COALESCE(v.unit,p.unit) AS unit,v.is_available
    FROM products p LEFT JOIN product_variants v ON v.product_id=p.product_id
    WHERE p.product_id IN (?) AND p.is_available=1`, [ids]);
  const byId = new Map(rows.map(row => [`${row.product_id}:${row.variant_id ?? "base"}`, row]));
  let total = 0;
  const lines = items.map((item, index) => {
    const variant = item.variant_id == null ? "base" : Number(item.variant_id);
    const row = byId.get(`${ids[index]}:${variant}`);
    const quantity = Number(item.quantity);
    if (!row || row.is_available === 0 || !Number.isSafeInteger(quantity) || quantity < 1) {
      throw new RequestError(400, "Choose an available product, the required variant and a positive whole quantity.");
    }
    const price = hundredths(row.price);
    total += price * quantity;
    if (price === null || !Number.isSafeInteger(total) || total > 999999999999) throw new RequestError(400, "Invalid quotation total.");
    return {
      product_id: row.product_id, product_name: row.product_name, brand: row.brand || "",
      variant_id: row.variant_id, variant_name: row.variant_name, variant_value: row.variant_value,
      unit: row.unit, quantity, unit_price: price / 100, subtotal: price * quantity / 100,
    };
  });
  const quotation = {
    quotation_number: generateQuotationNumber(), customer_name: customer_name.trim(),
    customer_phone: customer_phone.trim(), customer_address: customer_address.trim(),
    items: lines, subtotal: total / 100, status: "Pending",
  };
  const [result] = await db.promise().query(
    "INSERT INTO quotations (quotation_number,customer_name,customer_phone,customer_address,items,subtotal,status) VALUES (?,?,?,?,?,?,?)",
    [quotation.quotation_number, quotation.customer_name, quotation.customer_phone, quotation.customer_address,
      JSON.stringify(lines), quotation.subtotal, quotation.status]);
  res.status(201).json({ message: "Quotation request saved successfully.", quotation: { ...quotation, quotation_id: result.insertId } });
});

// ADMIN: GET ALL QUOTATIONS
router.get("/", verifyAdmin, (req, res) => {
  const sql = `
    SELECT *
    FROM quotations
    ORDER BY created_at DESC
  `;

  db.query(sql, (error, results) => {
    if (error) {
      console.error("Fetching quotations failed:", error);

      return res.status(500).json({
        message: "Unable to retrieve quotations.",
      });
    }

    const quotations = results.map(quotation => {
      let items = quotation.items;
      try {
        if (typeof items === "string") items = JSON.parse(items);
      } catch {
        items = [];
      }
      return { ...quotation, items: Array.isArray(items) ? items : [] };
    });

    return res.json(quotations);
  });
});

// ADMIN: UPDATE QUOTATION STATUS AND NOTES
router.patch("/:id/status", verifyAdmin, (req, res) => {
  const quotationId = Number(req.params.id);
  const { status, admin_notes } = req.body || {};

  const allowedStatuses = ["Pending", "Approved", "Rejected"];

  if (!Number.isInteger(quotationId) || quotationId <= 0) {
    return res.status(400).json({
      message: "Invalid quotation ID.",
    });
  }

  if (!allowedStatuses.includes(status) || (admin_notes != null && typeof admin_notes !== "string")) {
    return res.status(400).json({
      message: "Status must be Pending, Approved, or Rejected.",
    });
  }

  const sql = `
    UPDATE quotations
    SET status = ?, admin_notes = ?
    WHERE quotation_id = ?
  `;

  db.query(
    sql,
    [status, admin_notes?.trim() || null, quotationId],
    (error, result) => {
      if (error) {
        console.error("Updating quotation failed:", error);

        return res.status(500).json({
          message: "Unable to update quotation.",
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Quotation not found.",
        });
      }

      return res.json({
        message: "Quotation updated successfully.",
      });
    }
  );
});

module.exports = router;
