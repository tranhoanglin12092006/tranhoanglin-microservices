USE products_db;

-- 1. Bo sung size 38 va 44 cho tat ca san pham chua co (day du EU 38-44)
INSERT IGNORE INTO product_variants (product_id, size, sku, price, stock_quantity, active, created_at)
SELECT p.id, '38', CONCAT(COALESCE(NULLIF(p.sku_code, ''), CONCAT('P', p.id)), '-P', p.id, '-38'), p.price,
       CASE WHEN p.id % 3 = 0 THEN 0 ELSE 3 END, 1, NOW()
FROM products p;

INSERT IGNORE INTO product_variants (product_id, size, sku, price, stock_quantity, active, created_at)
SELECT p.id, '44', CONCAT(COALESCE(NULLIF(p.sku_code, ''), CONCAT('P', p.id)), '-P', p.id, '-44'), p.price,
       CASE WHEN p.id % 4 = 0 THEN 0 ELSE 2 END, 1, NOW()
FROM products p;

-- 2. Dong bo lai tong ton kho products.quantity = SUM(product_variants.stock_quantity)
UPDATE products p
JOIN (
  SELECT product_id, COALESCE(SUM(stock_quantity), 0) AS total_stock
  FROM product_variants
  WHERE active = 1
  GROUP BY product_id
) v ON v.product_id = p.id
SET p.quantity = v.total_stock;

-- 3. Bo sung nhieu anh phu (product_images) cho moi san pham chua du 3 anh
INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&q=80'
FROM products p
WHERE (SELECT COUNT(*) FROM product_images pi WHERE pi.product_id = p.id) < 3;

INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=900&q=80'
FROM products p
WHERE (SELECT COUNT(*) FROM product_images pi WHERE pi.product_id = p.id) < 3;

INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=900&q=80'
FROM products p
WHERE (SELECT COUNT(*) FROM product_images pi WHERE pi.product_id = p.id) < 3;
