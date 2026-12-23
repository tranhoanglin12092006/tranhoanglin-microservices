package com.example.product_service.service;

import com.example.product_service.dto.NewsRequest;
import com.example.product_service.dto.NewsResponse;
import com.example.product_service.entity.News;
import com.example.product_service.exception.ResourceNotFoundException;
import com.example.product_service.repository.NewsRepository;
import org.springframework.stereotype.Service;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;

@Service
public class NewsService {

    private final NewsRepository repository;

    public NewsService(NewsRepository repository) {
        this.repository = repository;
    }

    private NewsResponse toResponse(News n) {
        return new NewsResponse(
                n.getId(),
                n.getTitle(),
                n.getSlug(),
                n.getCategory(),
                n.getSummary(),
                n.getContent(),
                n.getThumbnailUrl(),
                n.getAuthor(),
                n.getPublished(),
                n.getViews(),
                n.getCreatedAt(),
                n.getUpdatedAt()
        );
    }

    private String normalizeSlug(String rawSlug, String fallbackTitle) {
        String source = (rawSlug != null && !rawSlug.isBlank()) ? rawSlug : fallbackTitle;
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

    private String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }

    public List<NewsResponse> getAll(boolean publishedOnly) {
        List<News> list = publishedOnly
                ? repository.findByPublishedTrueOrderByCreatedAtDesc()
                : repository.findAllByOrderByCreatedAtDesc();
        return list.stream().map(this::toResponse).toList();
    }

    public NewsResponse getById(Long id, boolean incrementViews) {
        News n = findOrThrow(id);
        if (incrementViews) {
            n.setViews((n.getViews() == null ? 0 : n.getViews()) + 1);
            n = repository.save(n);
        }
        return toResponse(n);
    }

    public NewsResponse create(NewsRequest request) {
        String cleanTitle = request.title().trim();
        String slug = normalizeSlug(request.slug(), cleanTitle);
        if (repository.existsByTitleIgnoreCase(cleanTitle)) {
            throw new IllegalArgumentException("Tiêu đề bài viết \"" + cleanTitle + "\" đã tồn tại.");
        }
        if (slug != null && repository.existsBySlugIgnoreCase(slug)) {
            throw new IllegalArgumentException("Slug bài viết \"" + slug + "\" đã được sử dụng.");
        }
        News n = new News();
        n.setTitle(cleanTitle);
        n.setSlug(slug);
        n.setCategory(blankToNull(request.category()) != null ? request.category().trim() : "Tin tức");
        n.setSummary(blankToNull(request.summary()));
        n.setContent(request.content().trim());
        n.setThumbnailUrl(blankToNull(request.thumbnailUrl()));
        n.setAuthor(blankToNull(request.author()) != null ? request.author().trim() : "VÉLOX Editorial");
        n.setPublished(request.published() != null ? request.published() : true);
        n.setViews(0);
        return toResponse(repository.save(n));
    }

    public NewsResponse update(Long id, NewsRequest request) {
        News existing = findOrThrow(id);
        String cleanTitle = request.title().trim();
        String slug = normalizeSlug(request.slug(), cleanTitle);
        if (repository.existsByTitleIgnoreCaseAndIdNot(cleanTitle, id)) {
            throw new IllegalArgumentException("Tiêu đề bài viết \"" + cleanTitle + "\" đã tồn tại.");
        }
        if (slug != null && repository.existsBySlugIgnoreCaseAndIdNot(slug, id)) {
            throw new IllegalArgumentException("Slug bài viết \"" + slug + "\" đã được sử dụng.");
        }
        existing.setTitle(cleanTitle);
        existing.setSlug(slug);
        existing.setCategory(blankToNull(request.category()) != null ? request.category().trim() : "Tin tức");
        existing.setSummary(blankToNull(request.summary()));
        existing.setContent(request.content().trim());
        existing.setThumbnailUrl(blankToNull(request.thumbnailUrl()));
        existing.setAuthor(blankToNull(request.author()) != null ? request.author().trim() : "VÉLOX Editorial");
        if (request.published() != null) existing.setPublished(request.published());
        return toResponse(repository.save(existing));
    }

    public void delete(Long id) {
        repository.delete(findOrThrow(id));
    }

    private News findOrThrow(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bài viết: " + id));
    }
}
