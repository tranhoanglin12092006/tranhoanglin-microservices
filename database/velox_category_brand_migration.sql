-- Migration bổ sung các trường đầy đủ cho bảng categories và brands trong products_db
USE products_db;

-- Bổ sung trường cho categories
ALTER TABLE categories
  ADD COLUMN IF NOT EXISTS slug VARCHAR(120) NULL UNIQUE AFTER name,
  ADD COLUMN IF NOT EXISTS image_url LONGTEXT NULL AFTER description,
  ADD COLUMN IF NOT EXISTS parent_id BIGINT NULL AFTER image_url,
  ADD COLUMN IF NOT EXISTS sort_order INT NOT NULL DEFAULT 0 AFTER parent_id,
  ADD COLUMN IF NOT EXISTS is_active TINYINT(1) NOT NULL DEFAULT 1 AFTER sort_order,
  ADD COLUMN IF NOT EXISTS created_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP AFTER is_active,
  ADD COLUMN IF NOT EXISTS updated_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at;

-- Bổ sung trường cho brands
ALTER TABLE brands
  ADD COLUMN IF NOT EXISTS slug VARCHAR(120) NULL UNIQUE AFTER name,
  ADD COLUMN IF NOT EXISTS logo_url LONGTEXT NULL AFTER description,
  ADD COLUMN IF NOT EXISTS country VARCHAR(80) NULL AFTER logo_url,
  ADD COLUMN IF NOT EXISTS website_url VARCHAR(255) NULL AFTER country,
  ADD COLUMN IF NOT EXISTS sort_order INT NOT NULL DEFAULT 0 AFTER website_url,
  ADD COLUMN IF NOT EXISTS is_active TINYINT(1) NOT NULL DEFAULT 1 AFTER sort_order,
  ADD COLUMN IF NOT EXISTS created_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP AFTER is_active,
  ADD COLUMN IF NOT EXISTS updated_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at;

-- Cập nhật dữ liệu mặc định cho bản ghi VÉLOX STUDIO hiện có
UPDATE categories
SET slug = COALESCE(slug, 'giay-chay-bo'),
    sort_order = CASE WHEN sort_order = 0 THEN 1 ELSE sort_order END,
    is_active = COALESCE(is_active, 1),
    created_at = COALESCE(created_at, NOW()),
    updated_at = NOW()
WHERE name = 'Giày chạy bộ';

UPDATE brands
SET slug = COALESCE(slug, 'velox-studio'),
    country = COALESCE(country, 'Việt Nam'),
    website_url = COALESCE(website_url, 'https://veloxstudio.vn'),
    sort_order = CASE WHEN sort_order = 0 THEN 1 ELSE sort_order END,
    is_active = COALESCE(is_active, 1),
    created_at = COALESCE(created_at, NOW()),
    updated_at = NOW()
WHERE name = 'VÉLOX STUDIO';
