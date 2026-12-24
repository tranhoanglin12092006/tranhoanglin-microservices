package com.example.user_service.dto;

import java.util.List;

public record AuthResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        String address,
        String role,
        String tier,
        List<String> permissions,
        String message,
        String token
) {
}
