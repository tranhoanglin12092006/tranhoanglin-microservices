package com.example.product_service.service;

import com.example.product_service.dto.ProductRequest;
import com.example.product_service.dto.ProductResponse;
import com.example.product_service.entity.Brand;
import com.example.product_service.entity.Category;
import com.example.product_service.entity.Product;
import com.example.product_service.exception.ResourceNotFoundException;
import com.example.product_service.repository.BrandRepository;
import com.example.product_service.repository.CategoryRepository;
import com.example.product_service.repository.ProductRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final BrandRepository brandRepository;

    public ProductService(
            ProductRepository productRepository,
            CategoryRepository categoryRepository,
            BrandRepository brandRepository) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.brandRepository = brandRepository;
    }

    private ProductResponse toResponse(Product product) {
        return new ProductResponse(
                product.getId(),
                product.getName(),
                product.getPrice(),
                product.getQuantity(),
                product.getDescription(),
                product.getCategory().getId(),
                product.getCategory().getName(),
                product.getBrand().getId(),
                product.getBrand().getName(),
                product.getSkuCode(),
                product.getColorName(),
                product.getPurpose(),
                product.getPurposeLabel(),
                product.getWeightGrams(),
                product.getOrigPrice(),
                product.getSalePercent(),
                product.getSoldPercent(),
                product.getIsNew(),
                product.getStockLabel(),
                product.getCushionScore(),
                product.getLightweightScore(),
                product.getGripScore(),
                product.getBreathabilityScore(),
                product.getSwatchHex(),
                product.getPaletteJson(),
                product.getImageMetaJson()
        );
    }

    public List<ProductResponse> getAll() {
        return productRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public Page<ProductResponse> search(
            String keyword,
            Long categoryId,
            Long brandId,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Pageable pageable) {
        String normalizedKeyword = (keyword != null && !keyword.isBlank()) ? keyword.trim() : null;
        return productRepository.search(normalizedKeyword, categoryId, brandId, minPrice, maxPrice, pageable)
                .map(this::toResponse);
    }

    public ProductResponse getById(Long id) {
        Product product = findProductOrThrow(id);
        return toResponse(product);
    }

    public ProductResponse create(ProductRequest request) {
        validateBusinessRules(null, request);
        Product product = new Product();
        applyRequest(product, request);
        return toResponse(productRepository.save(product));
    }

    public ProductResponse update(Long id, ProductRequest request) {
        Product existing = findProductOrThrow(id);
        validateBusinessRules(id, request);
        applyRequest(existing, request);
        return toResponse(productRepository.save(existing));
    }

    private void validateBusinessRules(Long currentId, ProductRequest request) {
        String trimmedName = request.name() != null ? request.name().trim() : "";
        boolean nameExists = (currentId == null)
                ? productRepository.existsByNameIgnoreCase(trimmedName)
                : productRepository.existsByNameIgnoreCaseAndIdNot(trimmedName, currentId);
        if (nameExists) {
            throw new IllegalArgumentException("Tên sản phẩm \"" + trimmedName + "\" đã tồn tại. Vui lòng nhập tên khác.");
        }

        if (request.skuCode() != null && !request.skuCode().isBlank()) {
            String trimmedSku = request.skuCode().trim();
            boolean skuExists = (currentId == null)
                    ? productRepository.existsBySkuCodeIgnoreCase(trimmedSku)
                    : productRepository.existsBySkuCodeIgnoreCaseAndIdNot(trimmedSku, currentId);
            if (skuExists) {
                throw new IllegalArgumentException("Mã SKU \"" + trimmedSku + "\" đã tồn tại. Vui lòng nhập mã SKU khác.");
            }
        }

        if (request.origPrice() != null && request.price() != null
                && request.origPrice().compareTo(BigDecimal.ZERO) > 0
                && request.origPrice().compareTo(request.price()) < 0) {
            throw new IllegalArgumentException("Giá gốc phải lớn hơn hoặc bằng giá bán.");
        }
    }

    public void delete(Long id) {
        Product existing = findProductOrThrow(id);
        productRepository.delete(existing);
    }

    private Product findProductOrThrow(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm: " + id));
    }

    private void applyRequest(Product product, ProductRequest request) {
        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục: " + request.categoryId()));
        Brand brand = brandRepository.findById(request.brandId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thương hiệu: " + request.brandId()));

        product.setName(request.name());
        product.setPrice(request.price());
        product.setQuantity(request.quantity());
        product.setDescription(request.description());
        product.setCategory(category);
        product.setBrand(brand);

        if (request.skuCode() != null) product.setSkuCode(request.skuCode());
        if (request.colorName() != null) product.setColorName(request.colorName());
        if (request.purpose() != null) product.setPurpose(request.purpose());
        if (request.purposeLabel() != null) product.setPurposeLabel(request.purposeLabel());
        if (request.weightGrams() != null) product.setWeightGrams(request.weightGrams());
        if (request.origPrice() != null) product.setOrigPrice(request.origPrice());
        if (request.salePercent() != null) product.setSalePercent(request.salePercent());
        if (request.soldPercent() != null) product.setSoldPercent(request.soldPercent());
        if (request.isNew() != null) product.setIsNew(request.isNew());
        if (request.stockLabel() != null) product.setStockLabel(request.stockLabel());
        if (request.cushionScore() != null) product.setCushionScore(request.cushionScore());
        if (request.lightweightScore() != null) product.setLightweightScore(request.lightweightScore());
        if (request.gripScore() != null) product.setGripScore(request.gripScore());
        if (request.breathabilityScore() != null) product.setBreathabilityScore(request.breathabilityScore());
        if (request.swatchHex() != null) product.setSwatchHex(request.swatchHex());
        if (request.paletteJson() != null) product.setPaletteJson(request.paletteJson());
        if (request.imageMetaJson() != null) product.setImageMetaJson(request.imageMetaJson());
    }

    public void updateQuantity(Long id, Integer quantity) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm: " + id));
        product.setQuantity(Math.max(0, quantity));
        productRepository.save(product);
    }
}
