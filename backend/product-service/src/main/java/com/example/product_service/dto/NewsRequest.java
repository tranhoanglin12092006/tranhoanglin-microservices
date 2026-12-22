package com.example.product_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record NewsRequest(
        @NotBlank(message = "Tiêu đề bài viết không được để trống")
        @Size(max = 200, message = "Tiêu đề tối đa 200 ký tự")
        String title,

        @Size(max = 220, message = "Slug tối đa 220 ký tự")
        String slug,

        @Size(max = 80, message = "Danh mục tối đa 80 ký tự")
        String category,

        @Size(max = 500, message = "Tóm tắt tối đa 500 ký tự")
        String summary,

        @NotBlank(message = "Nội dung bài viết không được để trống")
        String content,

        String thumbnailUrl,

        @Size(max = 100, message = "Tác giả tối đa 100 ký tự")
        String author,

        Boolean published
) {}
