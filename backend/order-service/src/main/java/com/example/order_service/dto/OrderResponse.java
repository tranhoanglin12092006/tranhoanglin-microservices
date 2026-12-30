package com.example.order_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderResponse(
        Long id,
        Long customerId,
        BigDecimal totalAmount,
        String status,
        LocalDateTime createdAt,
        String customerName,
        String shippingAddress,
        String phone,
        String ghnOrderCode,
        String goshipOrderCode,
        List<OrderItemSummary> items
) {
    public record OrderItemSummary(
            Long id,
            Long productId,
            String productName,
            Integer quantity,
            BigDecimal unitPrice,
            String size,
            String color
    ) {}
}
