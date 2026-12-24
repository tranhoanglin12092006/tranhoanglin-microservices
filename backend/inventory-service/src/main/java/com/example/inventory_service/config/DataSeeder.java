package com.example.inventory_service.config;

import com.example.inventory_service.entity.Inventory;
import com.example.inventory_service.entity.Supplier;
import com.example.inventory_service.repository.InventoryRepository;
import com.example.inventory_service.repository.SupplierRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.LocalDateTime;
import java.util.List;

@Configuration
public class DataSeeder {

    @Bean
    CommandLineRunner seedInventoryData(InventoryRepository repository) {
        return args -> {
            if (repository.count() == 0) {
                LocalDateTime now = LocalDateTime.now();
                repository.saveAll(List.of(
                        new Inventory(null, 1L, null, 15, 0, 5, now),
                        new Inventory(null, 2L, null, 10, 0, 3, now),
                        new Inventory(null, 3L, null, 12, 0, 3, now),
                        new Inventory(null, 4L, null, 20, 0, 5, now),
                        new Inventory(null, 5L, null, 8, 0, 2, now)
                ));
            }
        };
    }

    @Bean
    CommandLineRunner seedSupplierData(SupplierRepository supplierRepository) {
        return args -> {
            if (supplierRepository.count() == 0) {
                LocalDateTime now = LocalDateTime.now();
                supplierRepository.saveAll(List.of(
                        new Supplier(null, "Nike Vietnam Distribution", "02838221100", "orders@nike-dist.vn", "Quận 1, TP.HCM", "Nhà phân phối chính hãng Nike", true, now),
                        new Supplier(null, "Adidas Asia Supply Co.", "02838992200", "supply@adidas-asia.vn", "TP. Thủ Đức, TP.HCM", "Cung cấp dòng Ultraboost & Adizero", true, now),
                        new Supplier(null, "VELOX Factory Outlet", "02437663300", "factory@veloxstudio.vn", "KCN VSIP, Bình Dương", "Xưởng sản xuất nội bộ VÉLOX STUDIO", true, now)
                ));
            }
        };
    }
}
