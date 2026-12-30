package com.example.product_service.repository;

import com.example.product_service.entity.ProductVariant;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProductVariantRepository extends JpaRepository<ProductVariant, Long> {
    List<ProductVariant> findByProductIdOrderBySizeAsc(Long productId);
    Optional<ProductVariant> findByProductIdAndSizeIgnoreCase(Long productId, String size);
    Optional<ProductVariant> findByProductIdAndSizeIgnoreCaseAndColorIgnoreCase(Long productId, String size, String color);
    List<ProductVariant> findByProductIdAndSizeIgnoreCaseOrderByIdAsc(Long productId, String size);
    boolean existsByProductIdAndSizeIgnoreCase(Long productId, String size);
    boolean existsBySkuIgnoreCase(String sku);
}
