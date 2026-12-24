package com.example.promotion_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record VoucherResponse(
        Long id,
        String code,
        String discountType,
        BigDecimal discountValue,
        BigDecimal minOrderAmount,
        Integer usageLimit,
        Integer usedCount,
        Boolean active,
        LocalDateTime startDate,
        LocalDateTime endDate,
        String scope,
        String targetProductIds,
        Long targetUserId,
        String description
) {}
