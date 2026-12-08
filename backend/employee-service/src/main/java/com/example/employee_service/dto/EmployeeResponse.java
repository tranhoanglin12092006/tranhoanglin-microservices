package com.example.employee_service.dto;

import java.time.LocalDateTime;

public record EmployeeResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        String role,
        Boolean active,
        LocalDateTime createdAt
) {}
