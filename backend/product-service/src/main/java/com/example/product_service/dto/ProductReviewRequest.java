package com.example.product_service.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ProductReviewRequest(
        Long userId,

        @NotBlank(message = "Tên người đánh giá không được để trống")
        @Size(max = 120, message = "Tên tối đa 120 ký tự")
        String authorName,

        @NotNull(message = "Số sao không được để trống")
        @Min(value = 1, message = "Số sao tối thiểu là 1")
        @Max(value = 5, message = "Số sao tối đa là 5")
        Integer rating,

        @NotBlank(message = "Nội dung đánh giá không được để trống")
        @Size(max = 2000, message = "Nội dung đánh giá tối đa 2000 ký tự")
        String comment
) {}
