package com.example.order_service.dto;

public record NotificationRequest(
        Long customerId,
        Long orderId,
        String type,
        String channel,
        String title,
        String message
) {}
