package com.example.payment_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentResponse(
        Long id,
        Long orderId,
        Long paymentMethodId,
        String paymentMethodCode,
        String paymentMethodName,
        BigDecimal amount,
        String status,
        String transactionCode,
        LocalDateTime paidAt,
        LocalDateTime createdAt
) {}
