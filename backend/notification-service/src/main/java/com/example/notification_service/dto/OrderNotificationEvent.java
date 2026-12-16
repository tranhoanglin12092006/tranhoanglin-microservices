package com.example.notification_service.dto;

public record OrderNotificationEvent(
        Long customerId,
        Long orderId,
        String type,
        String channel,
        String title,
        String message,
        String eventId
) {
}
