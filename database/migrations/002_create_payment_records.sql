-- Zam Zam Traders payment ledger
-- Run once in the existing `zamzamtraders` database. Does not alter orders or
-- overwrite existing business records. Each row represents one receipt.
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
    FOREIGN KEY (order_id) REFERENCES orders(order_id),
  CONSTRAINT chk_payment_records_amount CHECK (amount > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
