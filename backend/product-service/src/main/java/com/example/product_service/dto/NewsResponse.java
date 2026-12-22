package com.example.product_service.dto;

import java.time.LocalDateTime;

public record NewsResponse(
        Long id,
        String title,
        String slug,
        String category,
        String summary,
        String content,
        String thumbnailUrl,
        String author,
        Boolean published,
        Integer views,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
