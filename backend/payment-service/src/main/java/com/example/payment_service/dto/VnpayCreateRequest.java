package com.example.payment_service.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record VnpayCreateRequest(
        @NotNull(message = "orderId không được để trống")
        Long orderId,

        @NotNull(message = "Số tiền không được để trống")
        @DecimalMin(value = "1000", message = "Số tiền thanh toán VNPay tối thiểu 1.000₫")
        BigDecimal amount,

        String orderInfo,
        String bankCode
) {
}
