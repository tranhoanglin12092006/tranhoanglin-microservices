package com.example.product_service.service;

import com.example.product_service.dto.BrandRequest;
import com.example.product_service.dto.BrandResponse;
import com.example.product_service.entity.Brand;
import com.example.product_service.exception.ResourceNotFoundException;
import com.example.product_service.repository.BrandRepository;
import com.example.product_service.repository.ProductRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;

@Service
public class BrandService {

    private final BrandRepository repository;
    private final ProductRepository productRepository;

    public BrandService(BrandRepository repository, ProductRepository productRepository) {
        this.repository = repository;
        this.productRepository = productRepository;
    }

    private BrandResponse toResponse(Brand brand) {
        long productCount = brand.getId() != null ? productRepository.countByBrandId(brand.getId()) : 0L;
        return new BrandResponse(
                brand.getId(),
                brand.getName(),
                brand.getSlug(),
                brand.getDescription(),
                brand.getLogoUrl(),
                brand.getCountry(),
                brand.getWebsiteUrl(),
                brand.getSortOrder() != null ? brand.getSortOrder() : 0,
                brand.getActive() != null ? brand.getActive() : true,
                productCount,
                brand.getCreatedAt(),
                brand.getUpdatedAt()
        );
    }

    private String normalizeSlug(String rawSlug, String fallbackName) {
        String source = (rawSlug != null && !rawSlug.isBlank()) ? rawSlug : fallbackName;
        if (source == null || source.isBlank()) return null;
        String normalized = Normalizer.normalize(source.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .replace('đ', 'd')
                .replace('Đ', 'D')
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
        return normalized.isBlank() ? null : normalized;
    }

    private String blankToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }

    public List<BrandResponse> getAll() {
        return repository.findAll(Sort.by(Sort.Order.asc("sortOrder"), Sort.Order.asc("id")))
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public BrandResponse getById(Long id) {
        Brand brand = findOrThrow(id);
        return toResponse(brand);
    }

    public BrandResponse create(BrandRequest request) {
        String cleanName = request.name().trim();
        String slug = normalizeSlug(request.slug(), cleanName);
        if (repository.existsByNameIgnoreCase(cleanName)) {
            throw new IllegalArgumentException("Tên thương hiệu \"" + cleanName + "\" đã tồn tại.");
        }
        if (slug != null && repository.existsBySlugIgnoreCase(slug)) {
            throw new IllegalArgumentException("Slug \"" + slug + "\" đã được sử dụng.");
        }
        Brand brand = new Brand();
        brand.setName(cleanName);
        brand.setSlug(slug);
        brand.setDescription(blankToNull(request.description()));
        brand.setLogoUrl(blankToNull(request.logoUrl()));
        brand.setCountry(blankToNull(request.country()));
        brand.setWebsiteUrl(blankToNull(request.websiteUrl()));
        brand.setSortOrder(request.sortOrder() != null ? request.sortOrder() : 0);
        brand.setActive(request.active() != null ? request.active() : true);
        return toResponse(repository.save(brand));
    }

    public BrandResponse update(Long id, BrandRequest request) {
        Brand existing = findOrThrow(id);
        String cleanName = request.name().trim();
        String slug = normalizeSlug(request.slug(), cleanName);
        if (repository.existsByNameIgnoreCaseAndIdNot(cleanName, id)) {
            throw new IllegalArgumentException("Tên thương hiệu \"" + cleanName + "\" đã tồn tại.");
        }
        if (slug != null && repository.existsBySlugIgnoreCaseAndIdNot(slug, id)) {
            throw new IllegalArgumentException("Slug \"" + slug + "\" đã được sử dụng.");
        }
        existing.setName(cleanName);
        existing.setSlug(slug);
        existing.setDescription(blankToNull(request.description()));
        existing.setLogoUrl(blankToNull(request.logoUrl()));
        existing.setCountry(blankToNull(request.country()));
        existing.setWebsiteUrl(blankToNull(request.websiteUrl()));
        existing.setSortOrder(request.sortOrder() != null ? request.sortOrder() : 0);
        existing.setActive(request.active() != null ? request.active() : true);
        return toResponse(repository.save(existing));
    }

    public void delete(Long id) {
        Brand existing = findOrThrow(id);
        long usedProducts = productRepository.countByBrandId(id);
        if (usedProducts > 0) {
            throw new IllegalArgumentException("Không thể xóa thương hiệu đang có " + usedProducts + " sản phẩm.");
        }
        repository.delete(existing);
    }

    private Brand findOrThrow(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thương hiệu: " + id));
    }
}
