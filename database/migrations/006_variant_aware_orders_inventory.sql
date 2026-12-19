-- V21: variant-level inventory and variant-aware order line snapshots.
-- Safe to run on an existing database; existing orders remain base-product lines.
CREATE TABLE IF NOT EXISTS product_variant_inventory (
  variant_id BIGINT NOT NULL PRIMARY KEY,
  product_id INT NOT NULL,
  quantity DECIMAL(10,2) NOT NULL DEFAULT 0,
  reorder_level DECIMAL(10,2) NOT NULL DEFAULT 0,
  last_restocked DATETIME NULL,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_variant_inventory_product (product_id)
);

ALTER TABLE order_items ADD COLUMN IF NOT EXISTS variant_id BIGINT NULL;

-- Create zero-stock inventory rows for variants that already exist.
INSERT INTO product_variant_inventory (variant_id, product_id, quantity, reorder_level)
SELECT pv.variant_id, pv.product_id, 0, 0
FROM product_variants pv
LEFT JOIN product_variant_inventory pvi ON pvi.variant_id = pv.variant_id
WHERE pvi.variant_id IS NULL;
