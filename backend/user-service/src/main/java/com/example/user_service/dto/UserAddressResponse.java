package com.example.user_service.dto;

import java.time.LocalDateTime;

public record UserAddressResponse(
        Long id,
        Long userId,
        String recipientName,
        String phone,
        String addressLine,
        String city,
        Boolean isDefault,
        LocalDateTime createdAt
) {
}
