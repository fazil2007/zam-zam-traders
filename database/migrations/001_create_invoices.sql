-- Run once in the existing TiDB database: USE zamzamtraders;
-- This is additive only; it does not alter or delete existing shop tables/data.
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
