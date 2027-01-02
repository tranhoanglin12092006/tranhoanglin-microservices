package com.example.payment_service.dto;

import java.math.BigDecimal;

/**
 * Sự kiện thay đổi trạng thái thanh toán VNPay / SePay gửi qua RabbitMQ sang order-service.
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
