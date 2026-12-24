package com.example.product_service.controller;

import com.example.product_service.dto.ProductReviewRequest;
import com.example.product_service.entity.ProductReview;
import com.example.product_service.exception.ResourceNotFoundException;
import com.example.product_service.repository.ProductRepository;
import com.example.product_service.repository.ProductReviewRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/products/{productId}/reviews")
public class ProductReviewController {

    private final ProductReviewRepository reviewRepository;
    private final ProductRepository productRepository;

    public ProductReviewController(
            ProductReviewRepository reviewRepository,
            ProductRepository productRepository) {
        this.reviewRepository = reviewRepository;
        this.productRepository = productRepository;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getReviews(@PathVariable Long productId) {
        List<ProductReview> reviews = reviewRepository.findByProductIdOrderByCreatedAtDesc(productId);
        double avg = reviews.isEmpty()
                ? 0.0
                : Math.round(reviews.stream().mapToInt(ProductReview::getRating).average().orElse(0.0) * 10.0) / 10.0;

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("productId", productId);
        res.put("totalReviews", reviews.size());
        res.put("averageRating", avg);
        res.put("reviews", reviews);
        return ResponseEntity.ok(res);
    }

    @PostMapping
    public ResponseEntity<ProductReview> createReview(
            @PathVariable Long productId,
            @Valid @RequestBody ProductReviewRequest request) {
        if (!productRepository.existsById(productId)) {
            throw new ResourceNotFoundException("Không tìm thấy sản phẩm: " + productId);
        }
        ProductReview review = new ProductReview();
        review.setProductId(productId);
        review.setUserId(request.userId());
        review.setAuthorName(request.authorName().trim());
        review.setRating(request.rating());
        review.setComment(request.comment().trim());
        review.setCreatedAt(LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.CREATED).body(reviewRepository.save(review));
    }

    @DeleteMapping("/{reviewId}")
    public ResponseEntity<Void> deleteReview(
            @PathVariable Long productId,
            @PathVariable Long reviewId) {
        ProductReview existing = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đánh giá: " + reviewId));
        if (!existing.getProductId().equals(productId)) {
            throw new IllegalArgumentException("Đánh giá không thuộc sản phẩm này.");
        }
        reviewRepository.delete(existing);
        return ResponseEntity.noContent().build();
    }
}
