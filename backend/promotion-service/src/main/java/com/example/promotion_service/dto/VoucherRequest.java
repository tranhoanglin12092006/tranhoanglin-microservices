package com.example.promotion_service.dto;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record VoucherRequest(
        @NotBlank(message = "Mã voucher không được để trống")
        @Size(max = 50, message = "Mã voucher tối đa 50 ký tự")
        String code,

        @NotBlank(message = "Loại giảm giá không được để trống (PERCENT/FIXED)")
        @Size(max = 20, message = "Loại giảm giá tối đa 20 ký tự")
        String discountType,

        @NotNull(message = "Giá trị giảm không được để trống")
        @Positive(message = "Giá trị giảm phải lớn hơn 0")
        BigDecimal discountValue,

        @NotNull(message = "Giá trị đơn tối thiểu không được để trống")
        @PositiveOrZero(message = "Giá trị đơn tối thiểu phải >= 0")
        BigDecimal minOrderAmount,

        @NotNull(message = "Giới hạn lượt dùng không được để trống")
        @Min(value = 1, message = "Giới hạn lượt dùng phải >= 1")
        Integer usageLimit,

        Boolean active,
        LocalDateTime startDate,
        LocalDateTime endDate,
        String scope,
        String targetProductIds,
        Long targetUserId,
        String description
) {}
