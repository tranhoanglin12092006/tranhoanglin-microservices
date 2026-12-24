package com.example.inventory_service.dto;

import java.time.LocalDateTime;

public record InventoryResponse(
        Long id,
        Long productId,
        Long variantId,
        Integer stockQuantity,
        Integer reservedQuantity,
        Integer availableQuantity,
        Integer minThreshold,
        LocalDateTime updatedAt
) {}
