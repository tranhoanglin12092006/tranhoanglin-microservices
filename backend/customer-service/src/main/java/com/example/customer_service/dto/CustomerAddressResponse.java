package com.example.customer_service.dto;

public record CustomerAddressResponse(
        Long id,
        Long customerId,
        String customerName,
        String recipientName,
        String phone,
        String addressLine,
        String city,
        Boolean isDefault
) {}
