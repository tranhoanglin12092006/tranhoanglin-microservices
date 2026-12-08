package com.example.customer_service.dto;

import java.time.LocalDateTime;

public record CustomerResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        String tier,
        Boolean active,
        LocalDateTime createdAt
) {}
