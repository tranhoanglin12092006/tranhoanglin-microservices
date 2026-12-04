package com.example.product_service.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record ProductRequest(
        @NotBlank(message = "Tên sản phẩm không được để trống")
        @Size(max = 200, message = "Tên sản phẩm tối đa 200 ký tự")
        String name,

        @NotNull(message = "Giá không được để trống")
        @Positive(message = "Giá phải lớn hơn 0")
        BigDecimal price,

        @NotNull(message = "Số lượng không được để trống")
        @PositiveOrZero(message = "Số lượng phải lớn hơn hoặc bằng 0")
        Integer quantity,

        @Size(max = 1000, message = "Mô tả tối đa 1000 ký tự")
        String description,

        @NotNull(message = "Danh mục không được để trống")
        @Positive(message = "Mã danh mục phải lớn hơn 0")
        Long categoryId,

        @NotNull(message = "Thương hiệu không được để trống")
        @Positive(message = "Mã thương hiệu phải lớn hơn 0")
        Long brandId
) {}
