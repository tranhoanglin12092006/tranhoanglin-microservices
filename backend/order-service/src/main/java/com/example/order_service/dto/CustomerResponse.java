package com.example.order_service.dto;

public record CustomerResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        String tier,
        Boolean active
) {}
