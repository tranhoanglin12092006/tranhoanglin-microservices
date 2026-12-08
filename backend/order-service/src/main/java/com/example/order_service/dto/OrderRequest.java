package com.example.order_service.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.util.List;

public record OrderRequest(
        Long customerId,

        @Size(max = 150, message = "Tên khách hàng tối đa 150 ký tự")
        String customerName,

        @Size(max = 500, message = "Địa chỉ giao hàng tối đa 500 ký tự")
        String shippingAddress,

        @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự")
        String phone,

        @Positive(message = "Mã phương thức thanh toán phải lớn hơn 0")
        Long paymentMethodId,

        @Size(max = 50, message = "Mã giảm giá tối đa 50 ký tự")
        String voucherCode,

        @NotEmpty(message = "Đơn hàng phải có sản phẩm")
        List<@NotNull @Valid OrderItemRequest> items
) {}
