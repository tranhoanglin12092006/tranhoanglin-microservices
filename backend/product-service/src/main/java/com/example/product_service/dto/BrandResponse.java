package com.example.product_service.dto;

import java.time.LocalDateTime;

public record BrandResponse(
        Long id,
        String name,
        String slug,
        String description,
        String logoUrl,
        String country,
        String websiteUrl,
        Integer sortOrder,
        Boolean active,
        Long productCount,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
