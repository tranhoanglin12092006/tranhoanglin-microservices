package com.example.order_service.dto;

import java.math.BigDecimal;

public record VoucherApplyRequest(
        String code,
        BigDecimal orderAmount
) {}
