-- V22: product collections/subcategories for a richer customer catalogue.
-- Safe for existing products: all current rows receive an empty collection name.
USE zamzamtraders;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS collection_name VARCHAR(100) NOT NULL DEFAULT '' AFTER brand;
