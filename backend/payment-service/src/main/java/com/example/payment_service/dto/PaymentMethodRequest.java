package com.example.payment_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PaymentMethodRequest(
        @NotBlank(message = "Mã phương thức không được để trống")
        @Size(max = 50, message = "Mã phương thức tối đa 50 ký tự")
        String code,

        @NotBlank(message = "Tên phương thức không được để trống")
        @Size(max = 150, message = "Tên phương thức tối đa 150 ký tự")
        String name,

        Boolean active
) {}
