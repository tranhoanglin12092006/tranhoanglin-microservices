package com.example.product_service.config;

import com.example.product_service.entity.Product;
import com.example.product_service.entity.ProductVariant;
import com.example.product_service.repository.ProductRepository;
import com.example.product_service.repository.ProductVariantRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.LocalDateTime;
import java.util.List;

@Configuration
public class ProductVariantSeeder {

    private static final List<String> DEFAULT_SIZES = List.of("39", "40", "41", "42", "43");

    @Bean
    CommandLineRunner seedProductVariants(
            ProductRepository productRepository,
            ProductVariantRepository variantRepository) {
        return args -> {
            if (variantRepository.count() > 0) {
                return;
            }
            List<Product> products = productRepository.findAll();
            for (Product p : products) {
                int total = p.getQuantity() != null ? Math.max(0, p.getQuantity()) : 0;
                int base = total / DEFAULT_SIZES.size();
                int remainder = total % DEFAULT_SIZES.size();
                String baseSku = (p.getSkuCode() != null && !p.getSkuCode().isBlank())
                        ? p.getSkuCode().trim()
                        : "P" + p.getId();

                for (int i = 0; i < DEFAULT_SIZES.size(); i++) {
                    String size = DEFAULT_SIZES.get(i);
                    int qty = base + (i < remainder ? 1 : 0);
                    // Tránh SKU trùng giữa các sản phẩm cũ
                    String sku = baseSku + "-P" + p.getId() + "-" + size;
                    if (variantRepository.existsBySkuIgnoreCase(sku)) {
                        continue;
                    }
                    ProductVariant v = new ProductVariant();
                    v.setProductId(p.getId());
                    v.setSize(size);
                    v.setSku(sku);
                    v.setPrice(p.getPrice());
                    v.setStockQuantity(qty);
                    v.setActive(true);
                    v.setCreatedAt(LocalDateTime.now());
                    variantRepository.save(v);
                }
            }
        };
    }
}
