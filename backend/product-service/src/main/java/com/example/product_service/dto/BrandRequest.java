package com.example.product_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record BrandRequest(
        @NotBlank(message = "Tên thương hiệu không được để trống")
        @Size(max = 100, message = "Tên thương hiệu tối đa 100 ký tự")
        String name,

        @Size(max = 120, message = "Slug tối đa 120 ký tự")
        String slug,

        @Size(max = 500, message = "Mô tả tối đa 500 ký tự")
        String description,

        String logoUrl,

        @Size(max = 80, message = "Quốc gia tối đa 80 ký tự")
        String country,

        @Size(max = 255, message = "Website tối đa 255 ký tự")
        String websiteUrl,

        Integer sortOrder,

        Boolean active
) {}
