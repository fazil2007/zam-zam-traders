-- Zam Zam Traders V24 consolidated additive schema repair.
-- Back up the database first, select your application database, then run this file once.
-- All CREATE statements preserve existing rows. No business tables are dropped.
-- Select the intended database in your SQL client before applying this file.

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS collection_name VARCHAR(100) NOT NULL DEFAULT '' AFTER brand;

ALTER TABLE order_items
  ADD COLUMN IF NOT EXISTS variant_id BIGINT NULL;

CREATE TABLE IF NOT EXISTS product_images (
  image_id BIGINT NOT NULL AUTO_INCREMENT,
  product_id INT NOT NULL,
  image_url VARCHAR(1000) NOT NULL,
  alt_text VARCHAR(180) NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  is_primary TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (image_id),
  KEY idx_product_images_product (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS product_variants (
  variant_id BIGINT NOT NULL AUTO_INCREMENT,
  product_id INT NOT NULL,
  variant_name VARCHAR(80) NOT NULL,
  variant_value VARCHAR(100) NOT NULL,
  price DECIMAL(12,2) NOT NULL DEFAULT 0,
  unit VARCHAR(30) NOT NULL DEFAULT 'Piece',
  sku VARCHAR(80) NOT NULL DEFAULT '',
  is_available TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (variant_id),
  KEY idx_product_variants_product (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS product_variant_inventory (
  variant_id BIGINT NOT NULL,
  product_id INT NOT NULL,
  quantity DECIMAL(10,2) NOT NULL DEFAULT 0,
  reorder_level DECIMAL(10,2) NOT NULL DEFAULT 0,
  last_restocked DATETIME NULL,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (variant_id),
  KEY idx_variant_inventory_product (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO product_variant_inventory (variant_id, product_id, quantity, reorder_level)
SELECT pv.variant_id, pv.product_id, 0, 0
FROM product_variants pv
LEFT JOIN product_variant_inventory pvi ON pvi.variant_id = pv.variant_id
WHERE pvi.variant_id IS NULL;

CREATE TABLE IF NOT EXISTS invoices (
  invoice_id BIGINT NOT NULL AUTO_INCREMENT,
  invoice_number VARCHAR(32) NOT NULL,
  order_id INT NOT NULL,
  customer_name VARCHAR(150) NOT NULL,
  customer_phone VARCHAR(20) DEFAULT NULL,
  invoice_total DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  invoice_date DATETIME NOT NULL,
  snapshot_json LONGTEXT NOT NULL,
  created_by INT DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (invoice_id),
  UNIQUE KEY uq_invoices_invoice_number (invoice_number),
  UNIQUE KEY uq_invoices_order_id (order_id),
  KEY idx_invoices_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS payment_records (
  payment_id BIGINT NOT NULL AUTO_INCREMENT,
  order_id INT NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  payment_method VARCHAR(30) NOT NULL,
  reference VARCHAR(120) DEFAULT NULL,
  notes VARCHAR(500) DEFAULT NULL,
  received_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (payment_id),
  KEY idx_payment_records_order_id (order_id),
  KEY idx_payment_records_received_at (received_at),
  CONSTRAINT fk_payment_records_order
    FOREIGN KEY (order_id) REFERENCES orders (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS quotations (
  quotation_id BIGINT NOT NULL AUTO_INCREMENT,
  quotation_number VARCHAR(40) NOT NULL,
  customer_name VARCHAR(150) NOT NULL,
  customer_phone VARCHAR(20) NOT NULL,
  customer_address VARCHAR(1000) DEFAULT NULL,
  items LONGTEXT NOT NULL,
  subtotal DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  status VARCHAR(20) NOT NULL DEFAULT 'Pending',
  admin_notes TEXT DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (quotation_id),
  UNIQUE KEY uq_quotations_number (quotation_number),
  KEY idx_quotations_created_at (created_at),
  KEY idx_quotations_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
