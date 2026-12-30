package com.example.product_service.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ProductVariantRequest(
        @NotBlank(message = "Size không được để trống")
        @Size(max = 20, message = "Size tối đa 20 ký tự")
        String size,

        @Size(max = 60, message = "SKU tối đa 60 ký tự")
        String sku,

        BigDecimal price,

        @Min(value = 0, message = "Tồn kho phải >= 0")
        Integer stockQuantity,

        Boolean active,

        @Size(max = 60, message = "Tên màu tối đa 60 ký tự")
        String color,

        @Size(max = 20, message = "Mã màu tối đa 20 ký tự")
        String colorHex
) {}
