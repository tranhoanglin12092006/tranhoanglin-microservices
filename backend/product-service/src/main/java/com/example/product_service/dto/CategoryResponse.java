package com.example.product_service.dto;

import java.time.LocalDateTime;

public record CategoryResponse(
        Long id,
        String name,
        String slug,
        String description,
        String imageUrl,
        Long parentId,
        Integer sortOrder,
        Boolean active,
        Long productCount,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
