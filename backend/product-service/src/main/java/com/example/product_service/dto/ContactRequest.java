package com.example.product_service.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ContactRequest(
        @NotBlank(message = "Họ tên không được để trống")
        @Size(max = 150, message = "Họ tên tối đa 150 ký tự")
        String fullName,

        @NotBlank(message = "Email không được để trống")
        @Email(message = "Email không đúng định dạng")
        @Size(max = 150, message = "Email tối đa 150 ký tự")
        String email,

        @Size(max = 30, message = "Số điện thoại tối đa 30 ký tự")
        String phone,

        @NotBlank(message = "Chủ đề không được để trống")
        @Size(max = 200, message = "Chủ đề tối đa 200 ký tự")
        String subject,

        @NotBlank(message = "Nội dung liên hệ không được để trống")
        String message
) {}
