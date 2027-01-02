package com.example.order_service.dto;

import java.math.BigDecimal;

/**
 * Sự kiện trạng thái thanh toán VNPay / SePay nhận từ payment-service qua RabbitMQ.
 */
public record PaymentStatusEvent(
        String eventId,
        Long orderId,
        String provider,
        String status,
        String transactionCode,
        BigDecimal amount,
        String message
) {
}
