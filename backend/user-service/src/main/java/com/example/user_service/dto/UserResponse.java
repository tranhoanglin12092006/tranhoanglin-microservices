package com.example.user_service.dto;

import java.time.LocalDateTime;
import java.util.List;

public record UserResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        String address,
        String role,
        String tier,
        String department,
        Boolean active,
        List<String> permissions,
        LocalDateTime createdAt
) {
}
