USE products_db;

-- 1. Nike Air Zoom Pegasus Turbo
INSERT INTO products (name, price, quantity, description, category_id, brand_id, sku_code, color_name, purpose, purpose_label, weight_grams, orig_price, sale_percent, is_new, cushion_score, lightweight_score, grip_score, breathability_score, swatch_hex, image_meta_json)
SELECT 'Nike Pegasus Turbo Crimson', 3490000, 24, 'Giày chạy bộ tốc độ cao với đế ZoomX phản hồi năng lượng vượt trội và thân lưới thoáng khí siêu nhẹ.', 4, 8, 'NK-PEG-01', 'Đỏ Crimson', 'speed', 'Tốc độ', 218, 3990000, 13, 1, 94, 95, 91, 93, '#DC2626', '{"type":"direct","url":"https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1000&q=85"}'
WHERE NOT EXISTS (SELECT 1 FROM products WHERE sku_code = 'NK-PEG-01');

-- 2. Adidas Ultraboost Light Neon
INSERT INTO products (name, price, quantity, description, category_id, brand_id, sku_code, color_name, purpose, purpose_label, weight_grams, orig_price, sale_percent, is_new, cushion_score, lightweight_score, grip_score, breathability_score, swatch_hex, image_meta_json)
SELECT 'Adidas Ultraboost Light Volt', 3890000, 22, 'Phiên bản Boost nhẹ nhất lịch sử kết hợp dệt Primeknit+ ôm chân và đế Continental bám đường tuyệt đối.', 4, 9, 'AD-UB-02', 'Xanh Volt', 'long', 'Đường dài', 245, 4590000, 15, 1, 97, 89, 95, 92, '#84CC16', '{"type":"direct","url":"https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=1000&q=85"}'
WHERE NOT EXISTS (SELECT 1 FROM products WHERE sku_code = 'AD-UB-02');

-- 3. New Balance Fresh Foam Cloud
INSERT INTO products (name, price, quantity, description, category_id, brand_id, sku_code, color_name, purpose, purpose_label, weight_grams, orig_price, sale_percent, is_new, cushion_score, lightweight_score, grip_score, breathability_score, swatch_hex, image_meta_json)
SELECT 'New Balance Fresh Foam Pastel', 3190000, 26, 'Thiết kế lifestyle pha chạy bộ nhẹ nhàng với lớp đệm Fresh Foam X êm ái cả ngày dài.', 8, 11, 'NB-FF-03', 'Trắng Pastel', 'long', 'Đường dài', 238, 3690000, 14, 1, 95, 90, 88, 94, '#CBD5E1', '{"type":"direct","url":"https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=1000&q=85"}'
WHERE NOT EXISTS (SELECT 1 FROM products WHERE sku_code = 'NB-FF-03');

-- 4. ASICS Gel-Trabuco Trail Terra
INSERT INTO products (name, price, quantity, description, category_id, brand_id, sku_code, color_name, purpose, purpose_label, weight_grams, orig_price, sale_percent, is_new, cushion_score, lightweight_score, grip_score, breathability_score, swatch_hex, image_meta_json)
SELECT 'ASICS Gel-Trabuco Trail Terra', 3590000, 19, 'Giày chạy địa hình chuyên dụng với gai đế ASICSGRIP bám đá sỏi và tấm bảo vệ bàn chân.', 7, 10, 'AS-TR-04', 'Xanh Rêu', 'long', 'Đường dài', 268, 4190000, 14, 1, 92, 86, 98, 89, '#15803D', '{"type":"direct","url":"https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?w=1000&q=85"}'
WHERE NOT EXISTS (SELECT 1 FROM products WHERE sku_code = 'AS-TR-04');

-- 5. VÉLOX Cloud Carbon Retro
INSERT INTO products (name, price, quantity, description, category_id, brand_id, sku_code, color_name, purpose, purpose_label, weight_grams, orig_price, sale_percent, is_new, cushion_score, lightweight_score, grip_score, breathability_score, swatch_hex, image_meta_json)
SELECT 'VELOX Cloud Retro White', 2790000, 28, 'Phong cách sneaker tối giản hiện đại phối da tổng hợp cao cấp và đế cao su lưu hóa êm nhẹ.', 8, 7, 'VLX-RT-05', 'Trắng Xám', 'speed', 'Tốc độ', 252, 3290000, 15, 1, 91, 92, 90, 91, '#64748B', '{"type":"direct","url":"https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?w=1000&q=85"}'
WHERE NOT EXISTS (SELECT 1 FROM products WHERE sku_code = 'VLX-RT-05');

-- Them 4 anh phu da dang cho tung san pham moi trong product_images
INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1000&q=85' FROM products p WHERE p.sku_code = 'NK-PEG-01' AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = p.id);
INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=1000&q=85' FROM products p WHERE p.sku_code = 'NK-PEG-01' AND (SELECT COUNT(*) FROM product_images WHERE product_id = p.id) = 1;
INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1514989940723-e8e51635b782?w=1000&q=85' FROM products p WHERE p.sku_code = 'NK-PEG-01' AND (SELECT COUNT(*) FROM product_images WHERE product_id = p.id) = 2;
INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=1000&q=85' FROM products p WHERE p.sku_code = 'NK-PEG-01' AND (SELECT COUNT(*) FROM product_images WHERE product_id = p.id) = 3;

INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=1000&q=85' FROM products p WHERE p.sku_code = 'AD-UB-02' AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = p.id);
INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1584735175315-9d5df23860e6?w=1000&q=85' FROM products p WHERE p.sku_code = 'AD-UB-02' AND (SELECT COUNT(*) FROM product_images WHERE product_id = p.id) = 1;
INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1539185441755-769473a23570?w=1000&q=85' FROM products p WHERE p.sku_code = 'AD-UB-02' AND (SELECT COUNT(*) FROM product_images WHERE product_id = p.id) = 2;
INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=1000&q=85' FROM products p WHERE p.sku_code = 'AD-UB-02' AND (SELECT COUNT(*) FROM product_images WHERE product_id = p.id) = 3;

INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=1000&q=85' FROM products p WHERE p.sku_code = 'NB-FF-03' AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = p.id);
INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=1000&q=85' FROM products p WHERE p.sku_code = 'NB-FF-03' AND (SELECT COUNT(*) FROM product_images WHERE product_id = p.id) = 1;
INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=1000&q=85' FROM products p WHERE p.sku_code = 'NB-FF-03' AND (SELECT COUNT(*) FROM product_images WHERE product_id = p.id) = 2;
INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1600269452121-4f2416e55c28?w=1000&q=85' FROM products p WHERE p.sku_code = 'NB-FF-03' AND (SELECT COUNT(*) FROM product_images WHERE product_id = p.id) = 3;

INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?w=1000&q=85' FROM products p WHERE p.sku_code = 'AS-TR-04' AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = p.id);
INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1515955656352-a1fa3ffcd111?w=1000&q=85' FROM products p WHERE p.sku_code = 'AS-TR-04' AND (SELECT COUNT(*) FROM product_images WHERE product_id = p.id) = 1;
INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1562183241-b937e95585b6?w=1000&q=85' FROM products p WHERE p.sku_code = 'AS-TR-04' AND (SELECT COUNT(*) FROM product_images WHERE product_id = p.id) = 2;
INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1605348532760-6753d2c43329?w=1000&q=85' FROM products p WHERE p.sku_code = 'AS-TR-04' AND (SELECT COUNT(*) FROM product_images WHERE product_id = p.id) = 3;

INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?w=1000&q=85' FROM products p WHERE p.sku_code = 'VLX-RT-05' AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = p.id);
INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1552346154-21d32810aba3?w=1000&q=85' FROM products p WHERE p.sku_code = 'VLX-RT-05' AND (SELECT COUNT(*) FROM product_images WHERE product_id = p.id) = 1;
INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1543508282-6319a3e2621f?w=1000&q=85' FROM products p WHERE p.sku_code = 'VLX-RT-05' AND (SELECT COUNT(*) FROM product_images WHERE product_id = p.id) = 2;
INSERT INTO product_images (product_id, image_url)
SELECT p.id, 'https://images.unsplash.com/photo-1575537302964-96cd47c06b1b?w=1000&q=85' FROM products p WHERE p.sku_code = 'VLX-RT-05' AND (SELECT COUNT(*) FROM product_images WHERE product_id = p.id) = 3;

-- Them du 7 size EU (38-44) vao product_variants cho 5 san pham moi
INSERT IGNORE INTO product_variants (product_id, size, sku, price, stock_quantity, active, created_at)
SELECT p.id, s.sz, CONCAT(p.sku_code, '-', s.sz), p.price, s.qty, 1, NOW()
FROM products p
CROSS JOIN (
  SELECT '38' AS sz, 2 AS qty UNION ALL
  SELECT '39', 4 UNION ALL
  SELECT '40', 5 UNION ALL
  SELECT '41', 5 UNION ALL
  SELECT '42', 4 UNION ALL
  SELECT '43', 3 UNION ALL
  SELECT '44', 2
) s
WHERE p.sku_code IN ('NK-PEG-01','AD-UB-02','NB-FF-03','AS-TR-04','VLX-RT-05');

-- Dong bo lai products.quantity = SUM(product_variants.stock_quantity)
UPDATE products p
JOIN (
  SELECT product_id, COALESCE(SUM(stock_quantity), 0) AS total_stock
  FROM product_variants
  WHERE active = 1
  GROUP BY product_id
) v ON v.product_id = p.id
SET p.quantity = v.total_stock
WHERE p.sku_code IN ('NK-PEG-01','AD-UB-02','NB-FF-03','AS-TR-04','VLX-RT-05');

-- Dong bo ton kho sang inventories_db.inventories de dat hang/thanh toan khong bi 404
INSERT INTO inventories_db.inventories (product_id, variant_id, stock_quantity, reserved_quantity, min_threshold, updated_at)
SELECT p.id, NULL, p.quantity, 0, 5, NOW()
FROM products_db.products p
WHERE p.sku_code IN ('NK-PEG-01','AD-UB-02','NB-FF-03','AS-TR-04','VLX-RT-05')
  AND NOT EXISTS (SELECT 1 FROM inventories_db.inventories i WHERE i.product_id = p.id);
