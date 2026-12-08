package com.example.payment_service.dto;

public record PaymentMethodResponse(
        Long id,
        String code,
        String name,
        Boolean active
) {}
