package com.example.product_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record ProductImageRequest(
        @NotNull(message = "Sản phẩm không được để trống")
        @Positive(message = "Mã sản phẩm phải lớn hơn 0")
        Long productId,

        @NotBlank(message = "Đường dẫn ảnh không được để trống")
        String imageUrl
) {}
