package com.example.user_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UserAddressRequest(
        @NotNull(message = "userId không được để trống")
        Long userId,

        @NotBlank(message = "Tên người nhận không được để trống")
        @Size(max = 150)
        String recipientName,

        @NotBlank(message = "Số điện thoại không được để trống")
        @Size(max = 20)
        String phone,

        @NotBlank(message = "Địa chỉ không được để trống")
        @Size(max = 300)
        String addressLine,

        @NotBlank(message = "Thành phố không được để trống")
        @Size(max = 100)
        String city,

        Boolean isDefault
) {
}
