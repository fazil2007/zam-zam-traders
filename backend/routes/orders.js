const express = require("express");
const router = express.Router();
const db = require("../db");
const { transaction, RequestError } = require("../transaction");
const { hundredths } = require("../amounts");
const verifyAdmin = require("../middleware/authMiddleware");

// ========================================
// GET: View all orders (Admin Only)
// GET /api/orders
// ========================================
router.get("/", verifyAdmin, (req, res) => {
  const sql = `
    SELECT
      order_id,
      customer_name,
      phone,
      delivery_address,
      total_amount,
      order_status,
      created_at
    FROM orders
    ORDER BY created_at DESC, order_id DESC
  `;

  db.query(sql, (error, results) => {
    if (error) {
      console.error("Fetch orders error:", error.message);

      return res.status(500).json({
        message: "Unable to fetch orders.",
      });
    }

    res.json(results);
  });
});

// ========================================
// GET: View one order with its products
// Admin Only
// GET /api/orders/:id
// ========================================
router.get("/:id", verifyAdmin, (req, res) => {
  const orderId = Number(req.params.id);

  if (!Number.isSafeInteger(orderId) || orderId <= 0) {
    return res.status(400).json({
      message: "Invalid order ID.",
    });
  }

  const orderSql = `
    SELECT
      order_id,
      customer_name,
      phone,
      delivery_address,
      total_amount,
      order_status,
      created_at
    FROM orders
    WHERE order_id = ?
  `;

  db.query(orderSql, [orderId], (error, orders) => {
    if (error) {
      console.error("Fetch order error:", error.message);

      return res.status(500).json({
        message: "Unable to fetch order.",
      });
    }

    if (orders.length === 0) {
      return res.status(404).json({
        message: "Order not found.",
      });
    }

    const itemsSql = `
      SELECT
        oi.product_id,
        p.product_name,
        p.brand,
        COALESCE(pv.unit, p.unit) AS unit,
        oi.variant_id,
        pv.variant_name,
        pv.variant_value,
        oi.quantity,
        oi.price,
        (oi.quantity * oi.price) AS subtotal
      FROM order_items oi
      JOIN products p ON oi.product_id = p.product_id
      LEFT JOIN product_variants pv ON oi.variant_id = pv.variant_id
      WHERE oi.order_id = ?
    `;

    db.query(itemsSql, [orderId], (itemsError, items) => {
      if (itemsError) {
        console.error(
          "Fetch order items error:",
          itemsError.message
        );

        return res.status(500).json({
          message: "Unable to fetch order items.",
        });
      }

      res.json({
        ...orders[0],
        items,
      });
    });
  });
});

// ========================================
// PUT: Update order status (Admin Only)
// PUT /api/orders/:id/status
// Restore stock when cancelling an order.
// ========================================
router.put("/:id/status", verifyAdmin, async (req, res) => {
  const orderId = Number(req.params.id);
  const { order_status } = req.body || {};

  const allowedStatuses = [
    "Pending",
    "Confirmed",
    "Processing",
    "Delivered",
    "Cancelled",
  ];

  if (!Number.isSafeInteger(orderId) || orderId <= 0) {
    return res.status(400).json({
      message: "Invalid order ID.",
    });
  }

  if (!allowedStatuses.includes(order_status)) {
    return res.status(400).json({
      message: "Please provide a valid order status.",
      allowed_statuses: allowedStatuses,
    });
  }

  const result = await transaction(async connection => {
    const [[order]] = await connection.query(
      "SELECT order_status FROM orders WHERE order_id=? FOR UPDATE", [orderId]);
    if (!order) throw new RequestError(404, "Order not found.");
    if (order.order_status === order_status) {
      return { message: "Order status is already up to date.", stock_restored: false };
    }
    if (order.order_status === "Cancelled") {
      throw new RequestError(400, "A cancelled order cannot be reopened. Create a new order instead.");
    }
    const cancel = order_status === "Cancelled";
    if (cancel) {
      const [items] = await connection.query(
        "SELECT product_id, variant_id, quantity FROM order_items WHERE order_id=? ORDER BY product_id,variant_id", [orderId]);
      if (!items.length) throw new RequestError(400, "This order has no items to restore.");
      for (const item of items) {
        const [restored] = item.variant_id
          ? await connection.query("UPDATE product_variant_inventory SET quantity=quantity+?,last_restocked=NOW() WHERE variant_id=? AND product_id=?",
            [item.quantity, item.variant_id, item.product_id])
          : await connection.query("UPDATE inventory SET quantity=quantity+?,last_restocked=NOW() WHERE product_id=?",
            [item.quantity, item.product_id]);
        if (restored.affectedRows !== 1) throw new RequestError(409, "An inventory record is missing. No changes were saved.");
      }
    }
    await connection.query("UPDATE orders SET order_status=? WHERE order_id=?", [order_status, orderId]);
    return { stock_restored: cancel, message: cancel ? "Order cancelled and stock restored successfully." : "Order status updated successfully!" };
  });
  res.json({ ...result, order_id: orderId, order_status });
});

// POST: Create an order with optional product variants
// Variant prices and stock are always resolved from the database.
// ========================================
router.post("/", async (req, res) => {
  const { customer_name, phone, delivery_address, items } = req.body || {};
  if (typeof customer_name !== "string" || !customer_name.trim() || customer_name.trim().length > 100 ||
      typeof phone !== "string" || !/^[0-9+\-\s()]{7,15}$/.test(phone.trim()) ||
      typeof delivery_address !== "string" || !delivery_address.trim() || delivery_address.trim().length > 1000) {
    return res.status(400).json({ message: "Enter a valid customer name, phone number and delivery address." });
  }
  if (!Array.isArray(items) || !items.length) return res.status(400).json({ message: "Your cart is empty." });
  if (items.length > 50) return res.status(400).json({ message: "An order can contain at most 50 cart lines." });

  const combined = new Map();
  for (const item of items) {
    if (!item || typeof item !== "object") throw new RequestError(400, "Invalid order line.");
    const productId = Number(item.product_id);
    const variantId = item.variant_id == null || item.variant_id === "" ? null : Number(item.variant_id);
    const quantity = Number(item.quantity);
    if (!Number.isSafeInteger(productId) || productId <= 0 || (variantId !== null && (!Number.isSafeInteger(variantId) || variantId <= 0)) || !Number.isSafeInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ message: "Invalid product, variant or quantity." });
    }
    const key = `${productId}:${variantId ?? "base"}`;
    const previous = combined.get(key);
    const totalQuantity = (previous?.quantity || 0) + quantity;
    if (!Number.isSafeInteger(totalQuantity) || totalQuantity > 99999999) return res.status(400).json({ message: "The requested quantity is too large." });
    combined.set(key, { product_id: productId, variant_id: variantId, quantity: totalQuantity });
  }
  const requested = [...combined.values()].sort((a, b) => a.product_id - b.product_id || (a.variant_id || 0) - (b.variant_id || 0));

  const result = await transaction(async connection => {
    const lines = [];
    let total = 0;
    for (const item of requested) {
      const { product_id, variant_id, quantity } = item;
      const [[product]] = await connection.query(
        "SELECT product_id,product_name,price FROM products WHERE product_id=? AND is_available=1 FOR UPDATE", [product_id]);
      if (!product) throw new RequestError(400, "A selected product is no longer available.");
      let price = product.price;
      if (variant_id) {
        const [[variant]] = await connection.query(
          "SELECT price FROM product_variants WHERE product_id=? AND variant_id=? AND is_available=1 FOR UPDATE",
          [product_id, variant_id]);
        if (!variant) throw new RequestError(400, "The selected variant is unavailable for this product.");
        price = variant.price;
      } else {
        const [[variant]] = await connection.query("SELECT variant_id FROM product_variants WHERE product_id=? LIMIT 1 FOR UPDATE", [product_id]);
        if (variant) throw new RequestError(400, `Choose a size or model for ${product.product_name}.`);
      }
      const amount = hundredths(price, 8);
      if (amount === null) throw new RequestError(400, "The selected price is outside the supported range.");
      total += amount * quantity;
      if (!Number.isSafeInteger(total) || total > 9999999999) throw new RequestError(400, "The order total is too large.");
      const [stock] = variant_id
        ? await connection.query("UPDATE product_variant_inventory SET quantity=quantity-? WHERE variant_id=? AND product_id=? AND quantity>=?",
          [quantity, variant_id, product_id, quantity])
        : await connection.query("UPDATE inventory SET quantity=quantity-? WHERE product_id=? AND quantity>=?",
          [quantity, product_id, quantity]);
      if (stock.affectedRows !== 1) throw new RequestError(409, `Insufficient stock for ${product.product_name}. Please refresh your cart.`);
      lines.push([product_id, quantity, price, variant_id]);
    }
    const [order] = await connection.query(
      "INSERT INTO orders (customer_name,phone,delivery_address,total_amount) VALUES (?,?,?,?)",
      [customer_name.trim(), phone.trim(), delivery_address.trim(), total / 100]);
    await connection.query("INSERT INTO order_items (order_id,product_id,quantity,price,variant_id) VALUES ?",
      [lines.map(line => [order.insertId, ...line])]);
    return { order_id: order.insertId, total_amount: total / 100 };
  });
  res.status(201).json({ ...result, order_status: "Pending", message: "Order placed successfully!", message_stock: "Inventory updated." });
});

// POST: Track a customer order
// POST /api/orders/track
// Requires order ID and phone number
// ========================================
router.post("/track", (req, res) => {
  const { order_id, phone } = req.body || {};

  const orderId = Number(order_id);

  if (
    !Number.isSafeInteger(orderId) ||
    orderId <= 0 ||
    typeof phone !== "string" ||
    !/^[0-9+\-\s()]{7,15}$/.test(phone.trim())
  ) {
    return res.status(400).json({
      message: "Please provide a valid order ID and phone number.",
    });
  }

  const orderSql = `
    SELECT
      order_id,
      customer_name,
      total_amount,
      order_status,
      created_at
    FROM orders
    WHERE order_id = ?
      AND phone = ?
  `;

  db.query(orderSql, [orderId, phone.trim()], (error, orders) => {
    if (error) {
      console.error("Customer order tracking error:", error.message);

      return res.status(500).json({
        message: "Unable to track your order right now.",
      });
    }

    if (orders.length === 0) {
      return res.status(404).json({
        message: "No order found with those details.",
      });
    }

    const order = orders[0];

    const itemsSql = `
      SELECT
        p.product_name,
        p.brand,
        COALESCE(pv.unit, p.unit) AS unit,
        oi.variant_id,
        pv.variant_name,
        pv.variant_value,
        oi.quantity,
        oi.price,
        (oi.quantity * oi.price) AS subtotal
      FROM order_items oi
      JOIN products p ON oi.product_id = p.product_id
      LEFT JOIN product_variants pv ON oi.variant_id = pv.variant_id
      WHERE oi.order_id = ?
    `;

    db.query(itemsSql, [orderId], (itemsError, items) => {
      if (itemsError) {
        console.error("Order tracking items error:", itemsError.message);

        return res.status(500).json({
          message: "Unable to retrieve your order items.",
        });
      }

      return res.json({
        ...order,
        items,
      });
    });
  });
});
module.exports = router;
