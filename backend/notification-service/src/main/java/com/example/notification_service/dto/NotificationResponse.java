package com.example.notification_service.dto;

import java.time.LocalDateTime;

public record NotificationResponse(
        Long id,
        Long customerId,
        Long orderId,
        String type,
        String channel,
        String title,
        String message,
        String status,
        LocalDateTime createdAt
) {}
