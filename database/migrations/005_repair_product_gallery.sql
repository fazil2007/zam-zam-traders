-- V20 repair migration: safely create the missing product gallery table.
-- This is safe to run even when migration 004 was only partially applied.
USE zamzamtraders;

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

-- Ensure the variants table exists too; existing records are preserved.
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
