package com.example.promotion_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;

public record VoucherApplyRequest(
        @NotBlank(message = "Mã voucher không được để trống")
        String code,

        @NotNull(message = "Tổng tiền đơn hàng không được để trống")
        @Positive(message = "Tổng tiền đơn hàng phải > 0")
        BigDecimal orderAmount
) {}
