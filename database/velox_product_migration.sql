-- Migration bổ sung các trường còn thiếu của bảng products cho giao diện VÉLOX STUDIO
-- Chạy an toàn trên MySQL products_db (không xóa dữ liệu cũ).
-- Lưu ý: Hibernate ddl-auto=update trong product-service cũng sẽ tự thêm các cột này khi khởi động.

USE products_db;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS sku_code VARCHAR(30) NULL,
  ADD COLUMN IF NOT EXISTS color_name VARCHAR(100) NULL,
  ADD COLUMN IF NOT EXISTS purpose VARCHAR(30) NULL,
  ADD COLUMN IF NOT EXISTS purpose_label VARCHAR(60) NULL,
  ADD COLUMN IF NOT EXISTS weight_grams INT NULL,
  ADD COLUMN IF NOT EXISTS orig_price DECIMAL(18,2) NULL,
  ADD COLUMN IF NOT EXISTS sale_percent INT NULL,
  ADD COLUMN IF NOT EXISTS sold_percent INT NULL,
  ADD COLUMN IF NOT EXISTS is_new TINYINT(1) NULL,
  ADD COLUMN IF NOT EXISTS stock_label VARCHAR(120) NULL,
  ADD COLUMN IF NOT EXISTS cushion_score INT NULL,
  ADD COLUMN IF NOT EXISTS lightweight_score INT NULL,
  ADD COLUMN IF NOT EXISTS grip_score INT NULL,
  ADD COLUMN IF NOT EXISTS breathability_score INT NULL,
  ADD COLUMN IF NOT EXISTS swatch_hex VARCHAR(20) NULL,
  ADD COLUMN IF NOT EXISTS palette_json TEXT NULL,
  ADD COLUMN IF NOT EXISTS image_meta_json LONGTEXT NULL;
