-- Khởi tạo cơ sở dữ liệu cho kiến trúc 7 Microservices (Lab 05)
-- 1. SQL Server (order-service :8082)
-- Chạy trên SQL Server Management Studio / sqlcmd:
-- CREATE DATABASE orders_db;
-- GO

-- 2. MySQL (6 services còn lại - Spring Boot tự tạo với ?createDatabaseIfNotExist=true)
CREATE DATABASE IF NOT EXISTS products_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS users_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS inventories_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS payments_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS promotions_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS notifications_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Lưu ý: Bảng và dữ liệu mẫu (categories, brands, products, users với 4 role,
-- inventories, payment_methods, promotions, notifications) được khởi tạo tự động
-- qua Hibernate ddl-auto=update và lớp DataSeeder trong từng Microservice.
