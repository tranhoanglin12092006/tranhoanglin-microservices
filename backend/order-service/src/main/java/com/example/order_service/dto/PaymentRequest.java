package com.example.order_service.dto;

import java.math.BigDecimal;

public record PaymentRequest(
        Long orderId,
        Long paymentMethodId,
        BigDecimal amount,
        String status
) {}
