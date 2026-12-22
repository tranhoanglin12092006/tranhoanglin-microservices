package com.example.product_service.dto;

import java.time.LocalDateTime;

public record ContactResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        String subject,
        String message,
        String status,
        String adminNote,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
