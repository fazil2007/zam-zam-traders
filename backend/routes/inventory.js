const express = require("express");
const router = express.Router();
const db = require("../db");
const { hundredths } = require("../amounts");
const verifyAdmin = require("../middleware/authMiddleware");

// ==========================================
// GET: View base-product inventory (Admin Only)
// ==========================================
router.get("/", verifyAdmin, (req, res) => {
  const sql = `
    SELECT
      i.product_id,
      p.product_name,
      p.brand,
      c.category_name,
      p.unit,
      i.quantity,
      i.reorder_level,
      CASE
        WHEN i.quantity <= i.reorder_level THEN 'Low Stock'
        ELSE 'In Stock'
      END AS stock_status
    FROM inventory i
    JOIN products p ON i.product_id = p.product_id
    LEFT JOIN categories c ON p.category_id = c.category_id
    ORDER BY i.quantity ASC, p.product_name ASC
  `;

  db.query(sql, (error, results) => {
    if (error) {
      console.error("Inventory fetch error:", error.message);

      return res.status(500).json({
        message: "Unable to fetch inventory.",
      });
    }

    res.json(results);
  });
});


// ==========================================
// GET: View variant-level inventory (Admin)
// ==========================================
router.get("/variants", verifyAdmin, (req, res) => {
  const sql = `
    SELECT pv.variant_id, pv.product_id, p.product_name, p.brand,
      pv.variant_name, pv.variant_value, pv.sku, pv.price, pv.unit,
      pv.is_available, pvi.quantity, pvi.reorder_level
    FROM product_variants pv
    JOIN products p ON p.product_id = pv.product_id
    LEFT JOIN product_variant_inventory pvi ON pvi.variant_id = pv.variant_id
    ORDER BY p.product_name, pv.variant_name, pv.variant_value
  `;
  db.query(sql, (error, rows) => {
    if (error) {
      console.error("Variant inventory fetch error:", error.message);
      return res.status(500).json({ message: "Unable to load variant inventory. Apply migration 006 first." });
    }
    res.json(rows);
  });
});

// ==========================================
// PUT: Update one variant's stock (Admin)
// ==========================================
router.put("/variants/:variantId", verifyAdmin, (req, res) => {
  const variantId = Number(req.params.variantId);
  const { quantity, reorder_level } = req.body || {};
  if (!Number.isSafeInteger(variantId) || variantId <= 0) return res.status(400).json({ message: "Invalid variant ID." });
  if (hundredths(quantity,8) === null || hundredths(reorder_level,8) === null) return res.status(400).json({ message: "Quantity and reorder level must be non-negative numbers." });
  db.query(`UPDATE product_variant_inventory SET quantity=?, reorder_level=?, last_restocked=NOW() WHERE variant_id=?`, [Number(quantity), Number(reorder_level), variantId], (error, result) => {
    if (error) {
      console.error("Variant stock update error:", error.message);
      return res.status(500).json({ message: "Unable to update variant stock. Apply migration 006 first." });
    }
    if (!result.affectedRows) return res.status(404).json({ message: "Variant inventory record not found. Re-save the variant from Product gallery & variants to initialise it." });
    res.json({ message: "Variant stock updated successfully.", variant_id: variantId, quantity: Number(quantity), reorder_level: Number(reorder_level) });
  });
});

// ==========================================
// PUT: Update stock (Admin Only)
// ==========================================
router.put("/:productId", verifyAdmin, (req, res) => {
  const productId = Number(req.params.productId);
  const { quantity, reorder_level } = req.body || {};

  // Validate product ID
  if (!Number.isSafeInteger(productId) || productId <= 0) {
    return res.status(400).json({
      message: "Invalid product ID.",
    });
  }

  // Validate stock quantity and reorder level
  if (
    hundredths(quantity,8) === null || hundredths(reorder_level,8) === null
  ) {
    return res.status(400).json({
      message:
        "Quantity and reorder level must be non-negative numbers with up to two decimal places.",
    });
  }

  const sql = `
    UPDATE inventory
    SET quantity = ?, reorder_level = ?
    WHERE product_id = ?
  `;

  db.query(
    sql,
    [quantity, reorder_level, productId],
    (error, result) => {
      if (error) {
        console.error("Inventory update error:", error.message);

        return res.status(500).json({
          message: "Unable to update inventory.",
        });
      }

      // Check whether the inventory record exists
      if (result.affectedRows === 0) {
        return db.query(
          "SELECT product_id FROM inventory WHERE product_id = ?",
          [productId],
          (lookupError, rows) => {
            if (lookupError) {
              return res.status(500).json({
                message: "Unable to verify inventory record.",
              });
            }

            if (rows.length === 0) {
              return res.status(404).json({
                message: "Inventory record not found.",
              });
            }

            return res.json({
              message: "Inventory is already up to date.",
              product_id: productId,
            });
          }
        );
      }

      res.json({
        message: "Inventory updated successfully!",
        product_id: productId,
        quantity,
        reorder_level,
      });
    }
  );
});

module.exports = router;
