package com.example.product_service.config;

import com.example.product_service.entity.Brand;
import com.example.product_service.entity.Category;
import com.example.product_service.entity.Product;
import com.example.product_service.entity.ProductImage;
import com.example.product_service.repository.BrandRepository;
import com.example.product_service.repository.CategoryRepository;
import com.example.product_service.repository.ProductImageRepository;
import com.example.product_service.repository.ProductRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;
import java.util.List;

@Configuration
public class DataSeeder {

    @Bean
    CommandLineRunner seedProductData(
            CategoryRepository categoryRepository,
            BrandRepository brandRepository,
            ProductRepository productRepository,
            ProductImageRepository productImageRepository) {
        return args -> {
            if (categoryRepository.count() == 0) {
                categoryRepository.saveAll(List.of(
                        new Category(null, "Laptop", "Máy tính xách tay văn phòng và gaming"),
                        new Category(null, "Điện thoại", "Điện thoại thông minh chính hãng"),
                        new Category(null, "Tai nghe", "Tai nghe không dây và có dây"),
                        new Category(null, "Chuột máy tính", "Chuột gaming và văn phòng"),
                        new Category(null, "Bàn phím", "Bàn phím cơ và bàn phím không dây")
                ));
            }

            if (brandRepository.count() == 0) {
                brandRepository.saveAll(List.of(
                        new Brand(null, "Dell", "Thương hiệu máy tính từ Mỹ"),
                        new Brand(null, "ASUS", "Thương hiệu phần cứng và laptop Đài Loan"),
                        new Brand(null, "Apple", "Hệ sinh thái thiết bị cao cấp"),
                        new Brand(null, "Sony", "Thiết bị âm thanh và điện tử Nhật Bản"),
                        new Brand(null, "Logitech", "Phụ kiện máy tính Thụy Sĩ")
                ));
            }

            if (productRepository.count() == 0) {
                List<Category> categories = categoryRepository.findAll();
                List<Brand> brands = brandRepository.findAll();

                Category laptop = categories.get(0);
                Category phone = categories.size() > 1 ? categories.get(1) : laptop;
                Category headphone = categories.size() > 2 ? categories.get(2) : laptop;
                Category mouse = categories.size() > 3 ? categories.get(3) : laptop;
                Category keyboard = categories.size() > 4 ? categories.get(4) : laptop;

                Brand dell = brands.get(0);
                Brand asus = brands.size() > 1 ? brands.get(1) : dell;
                Brand apple = brands.size() > 2 ? brands.get(2) : dell;
                Brand sony = brands.size() > 3 ? brands.get(3) : dell;
                Brand logitech = brands.size() > 4 ? brands.get(4) : dell;

                List<Product> products = productRepository.saveAll(List.of(
                        new Product(null, "Laptop Dell Inspiron 15", new BigDecimal("15990000.00"), 15, "Intel Core i5, RAM 16GB, SSD 512GB", laptop, dell),
                        new Product(null, "ASUS ROG Strix G16", new BigDecimal("32990000.00"), 10, "Laptop gaming RTX 4060, màn hình 165Hz", laptop, asus),
                        new Product(null, "MacBook Air M3 13 inch", new BigDecimal("27490000.00"), 12, "Apple M3, RAM 8GB, SSD 256GB", laptop, apple),
                        new Product(null, "iPhone 15 Pro 128GB", new BigDecimal("25990000.00"), 20, "Chip A17 Pro, khung Titan", phone, apple),
                        new Product(null, "ASUS Zenfone 11 Ultra", new BigDecimal("19490000.00"), 8, "Snapdragon 8 Gen 3, màn hình AMOLED 144Hz", phone, asus),
                        new Product(null, "Tai nghe Sony WH-1000XM5", new BigDecimal("7990000.00"), 18, "Chống ồn chủ động hàng đầu, pin 30 giờ", headphone, sony),
                        new Product(null, "AirPods Pro 2 USB-C", new BigDecimal("5890000.00"), 25, "Chống ồn chủ động, âm thanh không gian", headphone, apple),
                        new Product(null, "Chuột Logitech G102 Lightsync", new BigDecimal("450000.00"), 40, "Cảm biến 8000 DPI, LED RGB", mouse, logitech),
                        new Product(null, "Chuột Logitech MX Master 3S", new BigDecimal("2490000.00"), 14, "Chuột công thái học yên tĩnh, kết nối đa thiết bị", mouse, logitech),
                        new Product(null, "Bàn phím Logitech G Pro X", new BigDecimal("2890000.00"), 12, "Bàn phím cơ TKL chuyên game", keyboard, logitech)
                ));

                if (productImageRepository.count() == 0) {
                    List<String> urls = List.of(
                            "https://example.com/images/dell-inspiron-15.jpg",
                            "https://example.com/images/asus-rog-g16.jpg",
                            "https://example.com/images/macbook-air-m3.jpg",
                            "https://example.com/images/iphone-15-pro.jpg",
                            "https://example.com/images/zenfone-11-ultra.jpg",
                            "https://example.com/images/sony-wh1000xm5.jpg",
                            "https://example.com/images/airpods-pro-2.jpg",
                            "https://example.com/images/logitech-g102.jpg",
                            "https://example.com/images/logitech-mx-master-3s.jpg",
                            "https://example.com/images/logitech-g-pro-x.jpg"
                    );

                    for (int i = 0; i < products.size(); i++) {
                        productImageRepository.save(new ProductImage(null, products.get(i), urls.get(i)));
                    }
                }
            }
        };
    }
}
