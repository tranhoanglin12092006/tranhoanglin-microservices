package com.example.order_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record OrderUpdateRequest(
        @Size(max = 150, message = "Tên khách hàng tối đa 150 ký tự")
        String customerName,

        @Size(max = 500, message = "Địa chỉ giao hàng tối đa 500 ký tự")
        String shippingAddress,

        @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự")
        String phone,

        @NotBlank(message = "Trạng thái đơn hàng không được để trống")
        @Size(max = 50, message = "Trạng thái tối đa 50 ký tự")
        String status
) {}
