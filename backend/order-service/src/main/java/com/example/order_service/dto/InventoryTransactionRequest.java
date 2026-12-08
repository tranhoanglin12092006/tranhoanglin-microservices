package com.example.order_service.dto;

public record InventoryTransactionRequest(
        Long productId,
        String type,
        Integer quantity,
        String note
) {}
