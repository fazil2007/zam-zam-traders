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

// CREATE CUSTOMER QUOTATION
router.post("/", (req, res) => {
  const {
    customer_name,
    customer_phone,
    customer_address,
    items,
  } = req.body;

  if (
    !customer_name?.trim() ||
    !customer_phone?.trim() ||
    !Array.isArray(items) ||
    items.length === 0
  ) {
    return res.status(400).json({
      message: "Customer name, phone, and at least one product are required.",
    });
  }

  if (!/^[0-9+\-\s()]{7,20}$/.test(customer_phone.trim())) {
    return res.status(400).json({
      message: "Please provide a valid customer phone number.",
    });
  }

  let subtotal = 0;

  const validatedItems = [];

  for (const item of items) {
    const productId = Number(item.product_id);
    const quantity = Number(item.quantity);

    if (
      !Number.isInteger(productId) ||
      productId <= 0 ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      return res.status(400).json({
        message: "Each product must have a valid product ID and quantity.",
      });
    }

    validatedItems.push({
      product_id: productId,
      quantity,
    });
  }

  // Read current product prices from the database.
  const productIds = [...new Set(
    validatedItems.map((item) => item.product_id)
  )];

  const placeholders = productIds.map(() => "?").join(",");

  db.query(
    `SELECT product_id, product_name, brand, price, unit
     FROM products
     WHERE product_id IN (${placeholders})`,
    productIds,
    (productError, products) => {
      if (productError) {
        console.error("Quotation product lookup failed:", productError);

        return res.status(500).json({
          message: "Unable to validate quotation products.",
        });
      }

      if (products.length !== productIds.length) {
        return res.status(400).json({
          message: "One or more selected products do not exist.",
        });
      }

      const productMap = new Map(
        products.map((product) => [
          Number(product.product_id),
          product,
        ])
      );

      const quotationItems = validatedItems.map((item) => {
        const product = productMap.get(item.product_id);
        const price = Number(product.price) || 0;
        const lineTotal = price * item.quantity;

        subtotal += lineTotal;

        return {
          product_id: Number(product.product_id),
          product_name: product.product_name,
          brand: product.brand || "",
          unit: product.unit || "units",
          quantity: item.quantity,
          unit_price: price,
          subtotal: Number(lineTotal.toFixed(2)),
        };
      });

      subtotal = Number(subtotal.toFixed(2));

      const quotationNumber = generateQuotationNumber();

      const sql = `
        INSERT INTO quotations (
          quotation_number,
          customer_name,
          customer_phone,
          customer_address,
          items,
          subtotal,
          status
        )
        VALUES (?, ?, ?, ?, ?, ?, 'Pending')
      `;

      const values = [
        quotationNumber,
        customer_name.trim(),
        customer_phone.trim(),
        customer_address?.trim() || null,
        JSON.stringify(quotationItems),
        subtotal,
      ];

      db.query(sql, values, (insertError, result) => {
        if (insertError) {
          console.error("Quotation creation failed:", insertError);

          return res.status(500).json({
            message: "Unable to save quotation.",
          });
        }

        return res.status(201).json({
          message: "Quotation request saved successfully.",
          quotation: {
            quotation_id: result.insertId,
            quotation_number: quotationNumber,
            customer_name: customer_name.trim(),
            customer_phone: customer_phone.trim(),
            customer_address: customer_address?.trim() || "",
            items: quotationItems,
            subtotal,
            status: "Pending",
          },
        });
      });
    }
  );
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

    const quotations = results.map((quotation) => ({
      ...quotation,
      items:
        typeof quotation.items === "string"
          ? JSON.parse(quotation.items)
          : quotation.items,
    }));

    return res.json(quotations);
  });
});

// ADMIN: UPDATE QUOTATION STATUS AND NOTES
router.patch("/:id/status", verifyAdmin, (req, res) => {
  const quotationId = Number(req.params.id);
  const { status, admin_notes } = req.body;

  const allowedStatuses = ["Pending", "Approved", "Rejected"];

  if (!Number.isInteger(quotationId) || quotationId <= 0) {
    return res.status(400).json({
      message: "Invalid quotation ID.",
    });
  }

  if (!allowedStatuses.includes(status)) {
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