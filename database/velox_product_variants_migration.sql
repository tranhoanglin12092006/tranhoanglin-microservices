-- Tạo bảng product_variants trong products_db liên kết với products
USE products_db;

CREATE TABLE IF NOT EXISTS product_variants (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  product_id BIGINT NOT NULL,
  size VARCHAR(20) NOT NULL,
  sku VARCHAR(60) UNIQUE,
  price DECIMAL(18,2),
  stock_quantity INT NOT NULL DEFAULT 0,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_product_size (product_id, size),
  CONSTRAINT fk_product_variants_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bổ sung cột variant_id liên kết vào inventories_db.inventories
USE inventories_db;

ALTER TABLE inventories
  ADD COLUMN IF NOT EXISTS variant_id BIGINT NULL AFTER product_id;
