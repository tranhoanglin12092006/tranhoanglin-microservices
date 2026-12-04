-- Dữ liệu mẫu cho Product Service (MySQL - products_db)
USE products_db;

INSERT INTO categories (name, description) VALUES
('Laptop', 'Máy tính xách tay văn phòng và gaming'),
('Điện thoại', 'Điện thoại thông minh chính hãng'),
('Tai nghe', 'Tai nghe không dây và có dây'),
('Chuột máy tính', 'Chuột gaming và văn phòng'),
('Bàn phím', 'Bàn phím cơ và bàn phím không dây');

INSERT INTO brands (name, description) VALUES
('Dell', 'Thương hiệu máy tính từ Mỹ'),
('ASUS', 'Thương hiệu phần cứng và laptop Đài Loan'),
('Apple', 'Hệ sinh thái thiết bị cao cấp'),
('Sony', 'Thiết bị âm thanh và điện tử Nhật Bản'),
('Logitech', 'Phụ kiện máy tính Thụy Sĩ');

INSERT INTO products (name, price, quantity, description, category_id, brand_id) VALUES
('Laptop Dell Inspiron 15', 15990000.00, 15, 'Intel Core i5, RAM 16GB, SSD 512GB', 1, 1),
('ASUS ROG Strix G16', 32990000.00, 10, 'Laptop gaming RTX 4060, màn hình 165Hz', 1, 2),
('MacBook Air M3 13 inch', 27490000.00, 12, 'Apple M3, RAM 8GB, SSD 256GB', 1, 3),
('iPhone 15 Pro 128GB', 25990000.00, 20, 'Chip A17 Pro, khung Titan', 2, 3),
('ASUS Zenfone 11 Ultra', 19490000.00, 8, 'Snapdragon 8 Gen 3, màn hình AMOLED 144Hz', 2, 2),
('Tai nghe Sony WH-1000XM5', 7990000.00, 18, 'Chống ồn chủ động hàng đầu, pin 30 giờ', 3, 4),
('AirPods Pro 2 USB-C', 5890000.00, 25, 'Chống ồn chủ động, âm thanh không gian', 3, 3),
('Chuột Logitech G102 Lightsync', 450000.00, 40, 'Cảm biến 8000 DPI, LED RGB', 4, 5),
('Chuột Logitech MX Master 3S', 2490000.00, 14, 'Chuột công thái học yên tĩnh, kết nối đa thiết bị', 4, 5),
('Bàn phím Logitech G Pro X', 2890000.00, 12, 'Bàn phím cơ TKL chuyên game', 5, 5);

INSERT INTO product_images (product_id, image_url) VALUES
(1, 'https://example.com/images/dell-inspiron-15.jpg'),
(2, 'https://example.com/images/asus-rog-g16.jpg'),
(3, 'https://example.com/images/macbook-air-m3.jpg'),
(4, 'https://example.com/images/iphone-15-pro.jpg'),
(5, 'https://example.com/images/zenfone-11-ultra.jpg'),
(6, 'https://example.com/images/sony-wh1000xm5.jpg'),
(7, 'https://example.com/images/airpods-pro-2.jpg'),
(8, 'https://example.com/images/logitech-g102.jpg'),
(9, 'https://example.com/images/logitech-mx-master-3s.jpg'),
(10, 'https://example.com/images/logitech-g-pro-x.jpg');
