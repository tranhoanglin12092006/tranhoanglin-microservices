package com.example.inventory_service.dto;

import java.time.LocalDateTime;

public record InventoryTransactionResponse(
        Long id,
        Long productId,
        String type,
        Integer quantity,
        String note,
        LocalDateTime createdAt
) {}
