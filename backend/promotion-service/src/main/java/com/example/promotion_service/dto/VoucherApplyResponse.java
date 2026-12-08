package com.example.promotion_service.dto;

import java.math.BigDecimal;

public record VoucherApplyResponse(
        String code,
        BigDecimal discountAmount,
        BigDecimal finalAmount
) {}
