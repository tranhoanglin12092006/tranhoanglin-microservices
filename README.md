# ShopOnline – Hệ thống Quản lý bán hàng (Spring Boot & Microservices)

## 1. Thông tin sinh viên & Đề tài
- **Sinh viên:** Trần Hoàng Lin
- **MSSV:** 2124110134
- **Môn học:** Lập trình Web 3 – Spring Boot & Microservices (Lab 01 – Lab 05)
- **Đề tài:** Hệ thống Quản lý bán hàng theo kiến trúc Microservices

## 2. Danh sách Microservices, Port & Database

| STT | Service | Port | Database | Ghi chú |
|---:|---|---:|---|---|
| - | `discovery-server` | `8761` | - | Eureka Server (Service Discovery) |
| - | `config-server` | `8888` | - | Config Server (Native Profile → `config-repo/`) |
| - | `api-gateway` | `8080` | - | API Gateway WebFlux (`lb://`), CORS tập trung |
| 1 | `product-service` | `8081` | `products_db` (MySQL) | Danh mục, Thương hiệu, Sản phẩm, Tìm kiếm/Lọc/Phân trang |
| 2 | `order-service` | `8082` | `orders_db` (SQL Server) | Giỏ hàng, Đặt hàng, `@LoadBalanced RestClient`, RabbitMQ Producer, `@Scheduled` |
| 3 | `user-service` | `8083` | `users_db` (MySQL) | Gộp Customer + Employee, Auth & Phân quyền (`CUSTOMER`, `EMPLOYEE`, `MANAGER`, `ADMIN`) |
| 4 | `inventory-service` | `8084` | `inventories_db` (MySQL) | Tồn kho, Nhập/Xuất, Giữ hàng (`reserve`) & Hoàn hàng (`release`) |
| 5 | `payment-service` | `8085` | `payments_db` (MySQL) | Phương thức thanh toán, Giao dịch thanh toán |
| 6 | `promotion-service` | `8087` | `promotions_db` (MySQL) | Voucher giảm giá, Kiểm tra điều kiện & Áp dụng mã |
| 7 | `notification-service` | `8089` | `notifications_db` (MySQL) | RabbitMQ Consumer (`@RabbitListener`), Idempotency (`eventId`), Lưu thông báo |
| - | `frontend` (ReactJS) | `5173` | - | Gọi API qua Gateway `http://localhost:8080/api` |
| - | `RabbitMQ` | `5672` / `15672` | - | Message Broker (`order.exchange` → `order.notification.queue`) |

## 3. Công nghệ sử dụng
- **Backend:** Java 21, Spring Boot 4.2.0, Spring Data JPA, Jakarta Validation, `RestClient`, Spring AMQP (RabbitMQ), Lombok, SLF4J/Logback (`logs/<service>.log`).
- **Database:** MySQL (`3306`) và Microsoft SQL Server (`1433`).
- **Spring Cloud (`2026.0.0`):** Eureka Server/Client, Spring Cloud LoadBalancer (`@LoadBalanced`), API Gateway WebFlux, Config Server (`native` profile).
- **Frontend:** ReactJS 19, Vite, Axios, React Router DOM.

## 4. Các chức năng & Quy trình nghiệp vụ đã hoàn thành
- **CRUD & Tìm kiếm/Lọc/Phân trang:** Đầy đủ trên toàn bộ 7 Microservices và giao diện Admin (`/admin/*`).
- **Phân quyền & Mock Auth:** `user-service` phân chia 4 vai trò (`CUSTOMER`, `EMPLOYEE`, `MANAGER`, `ADMIN`) kèm quyền hạn; Frontend dùng tập trung `src/services/authService.js`.
- **Quy trình Đặt hàng (End-to-End):** Client/Admin → `order-service` → `RestClient` đồng bộ (kiểm tra User, Product, giữ Inventory, áp Promotion, tạo Payment) → `RabbitMQ` bất đồng bộ gửi thông báo sang `notification-service`.
- **Quy trình Cập nhật / Hủy đơn hàng:** Đổi trạng thái đơn → hoàn tồn kho (`InventoryClient.release`) nếu hủy → gửi thông báo qua `RabbitMQ` (chống trùng lặp theo `eventId`).
- **Tác vụ định kỳ:** `OrderScheduler` (`@Scheduled`) kiểm tra đơn `PENDING` và phát thông báo nhắc xử lý qua RabbitMQ.

## 5. Hướng dẫn chạy nhanh
1. Bật **MySQL** (`3306`), **SQL Server** (`1433`, tạo sẵn database `orders_db`) và **RabbitMQ** (`5672` / `15672`).

### Cách 1: Chạy tự động toàn bộ hệ thống
- Khởi chạy đồng thời 7 Backend Microservices + Frontend ReactJS tại thư mục gốc:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\start-all.ps1
  ```
- Dừng toàn bộ hệ thống:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\stop-all.ps1
  ```

### Cách 2: Chạy từng Service riêng lẻ
Mở từng cửa sổ Terminal riêng và chạy trong thư mục của từng service (để nạp đúng file `.env`):
```powershell
# 1. Product Service (:8081)
cd backend\product-service; .\mvnw.cmd spring-boot:run

# 2. Order Service (:8082)
cd backend\order-service; .\mvnw.cmd spring-boot:run

# 3. User Service (:8083)
cd backend\user-service; .\mvnw.cmd spring-boot:run

# 4. Inventory Service (:8084)
cd backend\inventory-service; .\mvnw.cmd spring-boot:run

# 5. Payment Service (:8085)
cd backend\payment-service; .\mvnw.cmd spring-boot:run

# 6. Promotion Service (:8087)
cd backend\promotion-service; .\mvnw.cmd spring-boot:run

# 7. Notification Service (:8088)
cd backend\notification-service; .\mvnw.cmd spring-boot:run

# 8. Frontend ReactJS (:5173)
cd frontend; npm install; npm.cmd run dev
```

### Truy cập hệ thống
- **Client / Admin Web:** `http://localhost:5173` (`http://localhost:5173/admin`)
- **RabbitMQ Management:** `http://localhost:15672` (`guest` / `guest`)
