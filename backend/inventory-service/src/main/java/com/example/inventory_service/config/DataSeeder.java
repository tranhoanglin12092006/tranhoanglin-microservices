package com.example.inventory_service.config;

import com.example.inventory_service.entity.Inventory;
import com.example.inventory_service.repository.InventoryRepository;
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
                        new Inventory(null, 1L, 15, 0, 5, now),
                        new Inventory(null, 2L, 10, 0, 3, now),
                        new Inventory(null, 3L, 12, 0, 3, now),
                        new Inventory(null, 4L, 20, 0, 5, now),
                        new Inventory(null, 5L, 8, 0, 2, now)
                ));
            }
        };
    }
}
