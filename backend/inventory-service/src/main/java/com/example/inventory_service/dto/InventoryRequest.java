package com.example.inventory_service.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

public record InventoryRequest(
        @NotNull(message = "Mã sản phẩm không được để trống")
        @Positive(message = "Mã sản phẩm phải lớn hơn 0")
        Long productId,

        Long variantId,

        @NotNull(message = "Số lượng tồn kho không được để trống")
        @PositiveOrZero(message = "Số lượng tồn kho phải >= 0")
        Integer stockQuantity,

        @PositiveOrZero(message = "Số lượng đang giữ phải >= 0")
        Integer reservedQuantity,

        @PositiveOrZero(message = "Ngưỡng cảnh báo phải >= 0")
        Integer minThreshold
) {}
