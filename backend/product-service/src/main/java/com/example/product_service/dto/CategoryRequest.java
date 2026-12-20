package com.example.product_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CategoryRequest(
        @NotBlank(message = "Tên danh mục không được để trống")
        @Size(max = 100, message = "Tên danh mục tối đa 100 ký tự")
        String name,

        @Size(max = 120, message = "Slug tối đa 120 ký tự")
        String slug,

        @Size(max = 500, message = "Mô tả tối đa 500 ký tự")
        String description,

        String imageUrl,

        Long parentId,

        Integer sortOrder,

        Boolean active
) {}
