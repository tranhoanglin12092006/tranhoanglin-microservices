package com.example.user_service.dto;

import jakarta.validation.constraints.NotBlank;

public record RoleUpdateRequest(
        @NotBlank(message = "Vai trò không được để trống (CUSTOMER/EMPLOYEE/MANAGER/ADMIN)")
        String role
) {
}
