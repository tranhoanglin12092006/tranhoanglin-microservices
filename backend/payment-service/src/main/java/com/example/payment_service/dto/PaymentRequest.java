package com.example.payment_service.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record PaymentRequest(
        @NotNull(message = "Mã đơn hàng không được để trống")
        @Positive(message = "Mã đơn hàng phải lớn hơn 0")
        Long orderId,

        @NotNull(message = "Phương thức thanh toán không được để trống")
        @Positive(message = "Mã phương thức thanh toán phải lớn hơn 0")
        Long paymentMethodId,

        @NotNull(message = "Số tiền thanh toán không được để trống")
        @Positive(message = "Số tiền phải lớn hơn 0")
        BigDecimal amount,

        @Size(max = 30, message = "Trạng thái tối đa 30 ký tự")
        String status,

        @Size(max = 100, message = "Mã giao dịch tối đa 100 ký tự")
        String transactionCode
) {}
