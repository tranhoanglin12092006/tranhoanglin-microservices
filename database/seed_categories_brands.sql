USE products_db;

INSERT IGNORE INTO categories (name, slug, description, sort_order, is_active, created_at, updated_at) VALUES
('Giày chạy địa hình', 'giay-chay-dia-hinh', 'Giày bám đường chuyên dụng cho cung đường trail, đồi núi và địa hình ẩm ướt.', 2, 1, NOW(), NOW()),
('Giày thời trang', 'giay-thoi-trang', 'Sneaker thiết kế tối giản, êm ái cho đi học, đi làm và dạo phố hằng ngày.', 3, 1, NOW(), NOW()),
('Phụ kiện chạy bộ', 'phu-kien-chay-bo', 'Tất thể thao, đai chạy bộ, bình nước mềm và phụ kiện hỗ trợ luyện tập.', 4, 1, NOW(), NOW()),
('Trang phục thể thao', 'trang-phuc-the-thao', 'Áo singlet thoáng khí, quần short chạy bộ và áo khoác gió siêu nhẹ.', 5, 1, NOW(), NOW());

INSERT IGNORE INTO brands (name, slug, description, country, website_url, sort_order, is_active, created_at, updated_at) VALUES
('Nike', 'nike', 'Thương hiệu thể thao toàn cầu nổi tiếng với dòng Pegasus, Vaporfly và Alphafly.', 'Mỹ', 'https://www.nike.com', 2, 1, NOW(), NOW()),
('Adidas', 'adidas', 'Thương hiệu thể thao Đức với công nghệ đế Boost và Lightstrike Pro.', 'Đức', 'https://www.adidas.com', 3, 1, NOW(), NOW()),
('ASICS', 'asics', 'Hãng giày chạy bộ Nhật Bản chuyên sâu về hỗ trợ trục chân và giảm chấn.', 'Nhật Bản', 'https://www.asics.com', 4, 1, NOW(), NOW()),
('New Balance', 'new-balance', 'Nổi bật với dòng Fresh Foam và FuelCell cân bằng giữa êm ái và tốc độ.', 'Mỹ', 'https://www.newbalance.com', 5, 1, NOW(), NOW());
