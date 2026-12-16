package com.example.order_service.dto;

import java.util.UUID;

public record OrderNotificationEvent(
        Long customerId,
        Long orderId,
        String type,
        String channel,
        String title,
        String message,
        String eventId
) {
    public OrderNotificationEvent(
            Long customerId,
            Long orderId,
            String type,
            String channel,
            String title,
            String message
    ) {
        this(customerId, orderId, type, channel, title, message, UUID.randomUUID().toString());
    }
}
