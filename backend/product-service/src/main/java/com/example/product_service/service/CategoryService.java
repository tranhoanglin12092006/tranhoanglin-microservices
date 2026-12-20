package com.example.product_service.service;

import com.example.product_service.dto.CategoryRequest;
import com.example.product_service.dto.CategoryResponse;
import com.example.product_service.entity.Category;
import com.example.product_service.exception.ResourceNotFoundException;
import com.example.product_service.repository.CategoryRepository;
import com.example.product_service.repository.ProductRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;

@Service
public class CategoryService {

    private final CategoryRepository repository;
    private final ProductRepository productRepository;

    public CategoryService(CategoryRepository repository, ProductRepository productRepository) {
        this.repository = repository;
        this.productRepository = productRepository;
    }

    private CategoryResponse toResponse(Category category) {
        long productCount = category.getId() != null ? productRepository.countByCategoryId(category.getId()) : 0L;
        return new CategoryResponse(
                category.getId(),
                category.getName(),
                category.getSlug(),
                category.getDescription(),
                category.getImageUrl(),
                category.getParentId(),
                category.getSortOrder() != null ? category.getSortOrder() : 0,
                category.getActive() != null ? category.getActive() : true,
                productCount,
                category.getCreatedAt(),
                category.getUpdatedAt()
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

    public List<CategoryResponse> getAll() {
        return repository.findAll(Sort.by(Sort.Order.asc("sortOrder"), Sort.Order.asc("id")))
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public CategoryResponse getById(Long id) {
        Category category = findOrThrow(id);
        return toResponse(category);
    }

    public CategoryResponse create(CategoryRequest request) {
        Category category = new Category();
        category.setName(request.name().trim());
        category.setSlug(normalizeSlug(request.slug(), request.name()));
        category.setDescription(blankToNull(request.description()));
        category.setImageUrl(blankToNull(request.imageUrl()));
        category.setParentId(request.parentId());
        category.setSortOrder(request.sortOrder() != null ? request.sortOrder() : 0);
        category.setActive(request.active() != null ? request.active() : true);
        return toResponse(repository.save(category));
    }

    public CategoryResponse update(Long id, CategoryRequest request) {
        Category existing = findOrThrow(id);
        existing.setName(request.name().trim());
        existing.setSlug(normalizeSlug(request.slug(), request.name()));
        existing.setDescription(blankToNull(request.description()));
        existing.setImageUrl(blankToNull(request.imageUrl()));
        // Ngăn danh mục tự làm cha của chính nó
        existing.setParentId(request.parentId() != null && !request.parentId().equals(id) ? request.parentId() : null);
        existing.setSortOrder(request.sortOrder() != null ? request.sortOrder() : 0);
        existing.setActive(request.active() != null ? request.active() : true);
        return toResponse(repository.save(existing));
    }

    public void delete(Long id) {
        Category existing = findOrThrow(id);
        repository.delete(existing);
    }

    private Category findOrThrow(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục: " + id));
    }
}
