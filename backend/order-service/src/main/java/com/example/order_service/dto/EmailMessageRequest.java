package com.example.order_service.dto;

public record EmailMessageRequest(
        Long orderId,
        String customerEmail,
        String customerName,
        String subject,
        String content
) {
}
