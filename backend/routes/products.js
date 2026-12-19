const express = require("express");
const router = express.Router();
const db = require("../db");
const { transaction, RequestError } = require("../transaction");
const { hundredths } = require("../amounts");
const verifyAdmin = require("../middleware/authMiddleware");

const variantsSql = `SELECT pv.variant_id, pv.product_id, pv.variant_name, pv.variant_value, pv.price,
  pv.unit, pv.sku, pv.is_available, pvi.quantity AS stock_quantity, pvi.reorder_level
  FROM product_variants pv LEFT JOIN product_variant_inventory pvi ON pvi.variant_id=pv.variant_id`;

function groupByProduct(rows) {
  const grouped = new Map();
  for (const row of rows) {
    if (!grouped.has(row.product_id)) grouped.set(row.product_id, []);
    grouped.get(row.product_id).push(row);
  }
  return grouped;
}

router.get("/", async (req, res) => {
  const [[products], [images], [variants]] = await Promise.all([
    db.promise().query(`SELECT p.product_id,p.product_name,p.description,p.brand,p.collection_name,
      p.price,p.unit,p.image_url,p.is_available,p.category_id,c.category_name,
      i.quantity AS stock_quantity, i.reorder_level
      FROM products p LEFT JOIN categories c ON p.category_id=c.category_id
      LEFT JOIN inventory i ON i.product_id=p.product_id ORDER BY p.product_id DESC`),
    db.promise().query("SELECT product_id,image_id,image_url,alt_text,sort_order,is_primary FROM product_images ORDER BY is_primary DESC,sort_order,image_id"),
    db.promise().query(`${variantsSql} ORDER BY pv.variant_id`),
  ]);
  const gallery = groupByProduct(images);
  const options = groupByProduct(variants);
  res.json(products.map(product => ({
    ...product, gallery_images: gallery.get(product.product_id) || [], variants: options.get(product.product_id) || [],
  })));
});

// POST: Add a new product (Admin Only)
// ==========================================
router.post("/", verifyAdmin, async (req, res) => {
  const {
    product_name,
    description,
    brand,
    collection_name,
    category_id,
    price,
    unit,
    image_url,
    quantity,
  } = req.body || {};

  // Validate required fields
  if (
    typeof product_name !== "string" ||
    !product_name.trim() ||
    !Number.isInteger(Number(category_id)) ||
    Number(category_id) <= 0 ||
    price === undefined ||
    price === null ||
    price === "" ||
    hundredths(price, 8) === null ||
    product_name.trim().length > 150 || String(brand ?? "").length > 100 ||
    String(image_url ?? "").length > 255 || String(unit ?? "").length > 30 ||
    typeof unit !== "string" ||
    !unit.trim()
  ) {
    return res.status(400).json({
      message:
        "Please provide a valid product name, category, price, and unit.",
    });
  }

  // Validate stock quantity
  const stockQuantity = Number(quantity ?? 0);

  if (!Number.isSafeInteger(stockQuantity) || stockQuantity < 0 || stockQuantity >= 100000000) {
    return res.status(400).json({
      message: "Stock quantity must be a non-negative whole number.",
    });
  }

  // Validate image URL
  if (
    image_url !== undefined &&
    image_url !== null &&
    typeof image_url !== "string"
  ) {
    return res.status(400).json({
      message: "Image URL must be text.",
    });
  }

  const sql = `
    INSERT INTO products
      (
        product_name,
        description,
        brand,
        collection_name,
        category_id,
        price,
        unit,
        image_url,
        is_available
      )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
  `;

  const values = [
    product_name.trim(),
    typeof description === "string" ? description : "",
    typeof brand === "string" ? brand : "",
    typeof collection_name === "string" ? collection_name.trim().slice(0, 100) : "",
    Number(category_id),
    Number(price),
    unit.trim(),
    typeof image_url === "string" ? image_url : "",
  ];

  const productId = await transaction(async connection => {
    const [product] = await connection.query(sql, values);
    await connection.query("INSERT INTO inventory (product_id,quantity,reorder_level) VALUES (?,?,10)", [product.insertId, stockQuantity]);
    return product.insertId;
  });
  res.status(201).json({ message: "Product added successfully!", product_id: productId });
});

// PUT: Edit an existing product (Admin Only)
// ==========================================
router.put("/:id", verifyAdmin, (req, res) => {
  const productId = Number(req.params.id);

  // Validate product ID
  if (!Number.isSafeInteger(productId) || productId <= 0) {
    return res.status(400).json({
      message: "Invalid product ID.",
    });
  }

  const {
    product_name,
    description,
    brand,
    collection_name,
    category_id,
    price,
    unit,
    image_url,
  } = req.body || {};

  // Validate product information
  if (
    typeof product_name !== "string" ||
    !product_name.trim() ||
    !Number.isSafeInteger(Number(category_id)) ||
    Number(category_id) <= 0 ||
    price === undefined ||
    price === null ||
    price === "" ||
    hundredths(price, 8) === null ||
    product_name.trim().length > 150 || String(brand ?? "").length > 100 ||
    String(image_url ?? "").length > 255 || String(unit ?? "").length > 30 ||
    typeof unit !== "string" ||
    !unit.trim()
  ) {
    return res.status(400).json({
      message:
        "Please provide a valid product name, category, price, and unit.",
    });
  }

  // Validate optional text fields
  if (
    (description != null && typeof description !== "string") ||
    (brand != null && typeof brand !== "string") ||
    (collection_name != null && typeof collection_name !== "string") ||
    (image_url != null && typeof image_url !== "string")
  ) {
    return res.status(400).json({
      message: "Description, brand, and image URL must be text.",
    });
  }

  const sql = `
    UPDATE products
    SET
      product_name = ?,
      description = ?,
      brand = ?,
      collection_name = ?,
      category_id = ?,
      price = ?,
      unit = ?,
      image_url = ?
    WHERE product_id = ?
  `;

  const values = [
    product_name.trim(),
    description || "",
    brand || "",
    typeof collection_name === "string" ? collection_name.trim().slice(0, 100) : "",
    Number(category_id),
    Number(price),
    unit.trim(),
    image_url || "",
    productId,
  ];

  db.query(sql, values, (error, result) => {
    if (error) {
      console.error("Product update error:", error.message);

      return res.status(500).json({
        message: "Unable to update product.",
      });
    }

    // Check whether the product exists if no rows changed
    if (result.affectedRows === 0) {
      return db.query(
        "SELECT product_id FROM products WHERE product_id = ?",
        [productId],
        (lookupError, rows) => {
          if (lookupError) {
            return res.status(500).json({
              message: "Unable to verify product.",
            });
          }

          if (rows.length === 0) {
            return res.status(404).json({
              message: "Product not found.",
            });
          }

          return res.json({
            message: "Product details are already up to date.",
            product_id: productId,
          });
        }
      );
    }

    res.json({
      message: "Product updated successfully!",
      product_id: productId,
    });
  });
});


function positiveId(value) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id <= 0) throw new RequestError(400, "Invalid catalogue ID.");
  return id;
}

async function lockProduct(connection, id) {
  const [[product]] = await connection.query("SELECT image_url FROM products WHERE product_id=? FOR UPDATE", [id]);
  if (!product) throw new RequestError(404, "Product not found.");
  return product;
}

router.get("/:id/media", async (req, res) => {
  const [rows] = await db.promise().query(
    "SELECT image_id,image_url,alt_text,sort_order,is_primary FROM product_images WHERE product_id=? ORDER BY is_primary DESC,sort_order,image_id",
    [positiveId(req.params.id)]);
  res.json(rows);
});

router.post("/:id/media", verifyAdmin, async (req, res) => {
  const id = positiveId(req.params.id);
  const { image_url, alt_text = "", is_primary = false } = req.body || {};
  if (typeof image_url !== "string" || image_url.length > (is_primary ? 255 : 1000) ||
      !URL.canParse(image_url) || !["http:", "https:"].includes(new URL(image_url).protocol)) {
    throw new RequestError(400, "Provide a valid public image URL. Primary URLs are limited to 255 characters.");
  }
  const imageId = await transaction(async connection => {
    await lockProduct(connection, id);
    if (is_primary) {
      await connection.query("UPDATE product_images SET is_primary=0 WHERE product_id=?", [id]);
      await connection.query("UPDATE products SET image_url=? WHERE product_id=?", [image_url.trim(), id]);
    }
    const [result] = await connection.query(
      "INSERT INTO product_images (product_id,image_url,alt_text,is_primary) VALUES (?,?,?,?)",
      [id, image_url.trim(), String(alt_text).slice(0,180), is_primary ? 1 : 0]);
    return result.insertId;
  });
  res.status(201).json({ image_id: imageId, message: "Gallery image added." });
});

router.delete("/:id/media/:imageId", verifyAdmin, async (req, res) => {
  const id = positiveId(req.params.id);
  const imageId = positiveId(req.params.imageId);
  await transaction(async connection => {
    const product = await lockProduct(connection, id);
    const [[image]] = await connection.query("SELECT image_url,is_primary FROM product_images WHERE image_id=? AND product_id=? FOR UPDATE", [imageId, id]);
    if (!image) throw new RequestError(404, "Image not found.");
    await connection.query("DELETE FROM product_images WHERE image_id=?", [imageId]);
    if (image.is_primary && product.image_url === image.image_url) {
      const [[next]] = await connection.query("SELECT image_id,image_url FROM product_images WHERE product_id=? AND CHAR_LENGTH(image_url)<=255 ORDER BY sort_order,image_id LIMIT 1", [id]);
      await connection.query("UPDATE products SET image_url=? WHERE product_id=?", [next?.image_url || "", id]);
      await connection.query("UPDATE product_images SET is_primary=(image_id=?) WHERE product_id=?", [next?.image_id || 0, id]);
    }
  });
  res.json({ message: "Gallery image deleted." });
});

router.get("/:id/variants", async (req, res) => {
  const [rows] = await db.promise().query(`${variantsSql} WHERE pv.product_id=? ORDER BY pv.variant_id DESC`, [positiveId(req.params.id)]);
  res.json(rows);
});

function variantFields(body = {}) {
  const { variant_name, variant_value, price, unit = "Piece", sku = "", is_available = 1 } = body;
  const fields = [variant_name, variant_value, unit];
  if (fields.some((value, i) => typeof value !== "string" || !value.trim() || value.length > [80,100,30][i])
      || typeof sku !== "string" || sku.length > 80 || hundredths(price,8) === null || ![0,1].includes(Number(is_available))) {
    throw new RequestError(400, "Provide a variant type, value, unit and valid price with up to two decimal places.");
  }
  return [variant_name.trim(), variant_value.trim(), Number(price), unit.trim(), sku.trim(), Number(is_available)];
}

router.post("/:id/variants", verifyAdmin, async (req, res) => {
  const id = positiveId(req.params.id);
  const fields = variantFields(req.body);
  const variantId = await transaction(async connection => {
    await lockProduct(connection, id);
    const [result] = await connection.query(
      "INSERT INTO product_variants (product_id,variant_name,variant_value,price,unit,sku,is_available) VALUES (?,?,?,?,?,?,?)",
      [id, ...fields]);
    await connection.query("INSERT INTO product_variant_inventory (variant_id,product_id,quantity,reorder_level) VALUES (?,?,0,0)", [result.insertId, id]);
    return result.insertId;
  });
  res.status(201).json({ variant_id: variantId, message: "Variant added. Set its stock in Variant inventory." });
});

router.put("/:id/variants/:variantId", verifyAdmin, async (req, res) => {
  const id = positiveId(req.params.id);
  const variantId = positiveId(req.params.variantId);
  const fields = variantFields(req.body);
  await transaction(async connection => {
    await lockProduct(connection, id);
    const [[old]] = await connection.query("SELECT * FROM product_variants WHERE variant_id=? AND product_id=? FOR UPDATE", [variantId, id]);
    if (!old) throw new RequestError(404, "Variant not found.");
    if (old.variant_name !== fields[0] || old.variant_value !== fields[1] || old.unit !== fields[3]) {
      await checkHistory(connection, variantId);
    }
    await connection.query("UPDATE product_variants SET variant_name=?, variant_value=?, price=?, unit=?, sku=?, is_available=? WHERE variant_id=? AND product_id=?",
      [...fields, variantId, id]);
    await connection.query("INSERT INTO product_variant_inventory (variant_id,product_id) VALUES (?,?) ON DUPLICATE KEY UPDATE product_id=?", [variantId, id, id]);
  });
  res.json({ message: "Variant updated successfully." });
});

async function checkHistory(connection, variantId) {
  const [[item]] = await connection.query("SELECT order_id FROM order_items WHERE variant_id=? LIMIT 1 FOR UPDATE", [variantId]);
  if (item) throw new RequestError(409, "This variant appears in order history. Keep its type, value and unit, or mark it unavailable.");
}

router.delete("/:id/variants/:variantId", verifyAdmin, async (req, res) => {
  const id = positiveId(req.params.id);
  const variantId = positiveId(req.params.variantId);
  await transaction(async connection => {
    await lockProduct(connection, id);
    await checkHistory(connection, variantId);
    await connection.query("DELETE FROM product_variant_inventory WHERE variant_id=? AND product_id=?", [variantId, id]);
    const [result] = await connection.query("DELETE FROM product_variants WHERE variant_id=? AND product_id=?", [variantId, id]);
    if (!result.affectedRows) throw new RequestError(404, "Variant not found.");
  });
  res.json({ message: "Variant and its stock record deleted." });
});

module.exports = router;
