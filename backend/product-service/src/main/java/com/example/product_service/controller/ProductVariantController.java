package com.example.product_service.controller;

import com.example.product_service.dto.ProductVariantRequest;
import com.example.product_service.entity.Product;
import com.example.product_service.entity.ProductVariant;
import com.example.product_service.exception.ResourceNotFoundException;
import com.example.product_service.repository.ProductRepository;
import com.example.product_service.repository.ProductVariantRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api")
public class ProductVariantController {

    private final ProductVariantRepository variantRepository;
    private final ProductRepository productRepository;

    public ProductVariantController(
            ProductVariantRepository variantRepository,
            ProductRepository productRepository) {
        this.variantRepository = variantRepository;
        this.productRepository = productRepository;
    }

    @GetMapping("/product-variants")
    public ResponseEntity<List<ProductVariant>> getAll() {
        return ResponseEntity.ok(variantRepository.findAll());
    }

    @GetMapping("/products/{productId}/variants")
    public ResponseEntity<List<ProductVariant>> getByProduct(@PathVariable Long productId) {
        return ResponseEntity.ok(variantRepository.findByProductIdOrderBySizeAsc(productId));
    }

    @PostMapping("/products/{productId}/variants")
    public ResponseEntity<ProductVariant> create(
            @PathVariable Long productId,
            @Valid @RequestBody ProductVariantRequest request) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm: " + productId));

        String size = request.size().trim().toUpperCase();
        if (variantRepository.existsByProductIdAndSizeIgnoreCase(productId, size)) {
            throw new IllegalArgumentException("Size \"" + size + "\" đã tồn tại cho sản phẩm này.");
        }

        String baseSku = (product.getSkuCode() != null && !product.getSkuCode().isBlank())
                ? product.getSkuCode().trim()
                : "P" + productId;
        String sku = (request.sku() != null && !request.sku().isBlank())
                ? request.sku().trim()
                : baseSku + "-" + size;
        if (variantRepository.existsBySkuIgnoreCase(sku)) {
            sku = sku + "-" + System.currentTimeMillis() % 10000;
        }

        ProductVariant variant = new ProductVariant();
        variant.setProductId(productId);
        variant.setSize(size);
        variant.setColor(
                request.color() != null && !request.color().isBlank()
                        ? request.color().trim()
                        : product.getColorName()
        );
        variant.setColorHex(
                request.colorHex() != null && !request.colorHex().isBlank()
                        ? request.colorHex().trim()
                        : product.getSwatchHex()
        );
        variant.setSku(sku);
        variant.setPrice(request.price() != null ? request.price() : product.getPrice());
        variant.setStockQuantity(request.stockQuantity() != null ? request.stockQuantity() : 0);
        variant.setActive(request.active() != null ? request.active() : Boolean.TRUE);
        variant.setCreatedAt(LocalDateTime.now());

        ProductVariant saved = variantRepository.save(variant);
        syncParentProductTotalStock(productId);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/products/{productId}/variants/{variantId}")
    public ResponseEntity<ProductVariant> update(
            @PathVariable Long productId,
            @PathVariable Long variantId,
            @Valid @RequestBody ProductVariantRequest request) {
        ProductVariant existing = variantRepository.findById(variantId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy biến thể size: " + variantId));
        if (!existing.getProductId().equals(productId)) {
            throw new IllegalArgumentException("Biến thể không thuộc sản phẩm này.");
        }

        String newSize = request.size().trim().toUpperCase();
        if (!existing.getSize().equalsIgnoreCase(newSize)
                && variantRepository.existsByProductIdAndSizeIgnoreCase(productId, newSize)) {
            throw new IllegalArgumentException("Size \"" + newSize + "\" đã tồn tại cho sản phẩm này.");
        }

        existing.setSize(newSize);
        if (request.sku() != null && !request.sku().isBlank()) {
            existing.setSku(request.sku().trim());
        }
        if (request.price() != null) {
            existing.setPrice(request.price());
        }
        if (request.stockQuantity() != null) {
            existing.setStockQuantity(request.stockQuantity());
        }
        if (request.active() != null) {
            existing.setActive(request.active());
        }
        if (request.color() != null) {
            existing.setColor(request.color().trim());
        }
        if (request.colorHex() != null) {
            existing.setColorHex(request.colorHex().trim());
        }

        ProductVariant saved = variantRepository.save(existing);
        syncParentProductTotalStock(productId);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/products/{productId}/variants/{variantId}")
    public ResponseEntity<Void> delete(
            @PathVariable Long productId,
            @PathVariable Long variantId) {
        ProductVariant existing = variantRepository.findById(variantId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy biến thể size: " + variantId));
        if (!existing.getProductId().equals(productId)) {
            throw new IllegalArgumentException("Biến thể không thuộc sản phẩm này.");
        }
        variantRepository.delete(existing);
        syncParentProductTotalStock(productId);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/products/{productId}/variants/stock")
    public ResponseEntity<ProductVariant> adjustStock(
            @PathVariable Long productId,
            @RequestParam String size,
            @RequestParam(required = false) String color,
            @RequestParam int delta) {
        String normalizedSize = size == null ? "" : size.trim().toUpperCase();
        if (normalizedSize.isEmpty()) {
            throw new IllegalArgumentException("Thiếu thông tin size cần cập nhật tồn kho.");
        }
        String normalizedColor = color == null ? "" : color.trim();
        ProductVariant variant = null;
        if (!normalizedColor.isEmpty()) {
            variant = variantRepository
                    .findByProductIdAndSizeIgnoreCaseAndColorIgnoreCase(productId, normalizedSize, normalizedColor)
                    .orElse(null);
        }
        if (variant == null) {
            List<ProductVariant> matches = variantRepository.findByProductIdAndSizeIgnoreCaseOrderByIdAsc(productId, normalizedSize);
            if (!matches.isEmpty()) {
                variant = matches.stream()
                        .filter(v -> delta >= 0 || (v.getStockQuantity() != null && v.getStockQuantity() + delta >= 0))
                        .findFirst()
                        .orElse(matches.get(0));
            }
        }
        if (variant == null) {
            throw new ResourceNotFoundException(
                    "Không tìm thấy biến thể size " + normalizedSize
                            + (normalizedColor.isEmpty() ? "" : " · màu " + normalizedColor)
                            + " của sản phẩm #" + productId);
        }

        int current = variant.getStockQuantity() == null ? 0 : variant.getStockQuantity();
        int next = current + delta;
        if (delta < 0 && next < 0) {
            throw new IllegalArgumentException(
                    "Không đủ tồn kho cho size " + normalizedSize
                            + (variant.getColor() != null ? " · màu " + variant.getColor() : "")
                            + " (chỉ còn " + current + " sp).");
        }
        variant.setStockQuantity(Math.max(0, next));
        ProductVariant saved = variantRepository.save(variant);
        syncParentProductTotalStock(productId);
        return ResponseEntity.ok(saved);
    }

    private void syncParentProductTotalStock(Long productId) {
        List<ProductVariant> variants = variantRepository.findByProductIdOrderBySizeAsc(productId);
        if (variants.isEmpty()) return;
        int total = variants.stream()
                .filter(v -> Boolean.TRUE.equals(v.getActive()))
                .mapToInt(v -> v.getStockQuantity() == null ? 0 : Math.max(0, v.getStockQuantity()))
                .sum();
        productRepository.findById(productId).ifPresent(p -> {
            p.setQuantity(total);
            productRepository.save(p);
        });
    }
}
