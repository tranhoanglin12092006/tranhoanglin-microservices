package com.example.payment_service.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record SepayCreateRequest(
        @NotNull(message = "Mã đơn hàng không được để trống")
        Long orderId,

        @NotNull(message = "Số tiền không được để trống")
        @DecimalMin(value = "1000", message = "Số tiền thanh toán phải từ 1.000₫")
        BigDecimal amount,

        String orderDescription,

        String paymentMethod
) {}
