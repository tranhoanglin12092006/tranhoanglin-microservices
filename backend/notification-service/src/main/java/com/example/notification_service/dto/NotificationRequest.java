package com.example.notification_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record NotificationRequest(
        Long customerId,
        Long orderId,

        @NotBlank(message = "Loại thông báo không được để trống (ORDER_STATUS/PAYMENT/PROMOTION)")
        @Size(max = 50, message = "Loại thông báo tối đa 50 ký tự")
        String type,

        @Size(max = 30, message = "Kênh gửi tối đa 30 ký tự")
        String channel,

        @NotBlank(message = "Tiêu đề không được để trống")
        @Size(max = 200, message = "Tiêu đề tối đa 200 ký tự")
        String title,

        @NotBlank(message = "Nội dung thông báo không được để trống")
        @Size(max = 1000, message = "Nội dung tối đa 1000 ký tự")
        String message
) {}
