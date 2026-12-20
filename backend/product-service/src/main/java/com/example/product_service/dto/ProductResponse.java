package com.example.product_service.dto;

import java.math.BigDecimal;

public record ProductResponse(
        Long id,
        String name,
        BigDecimal price,
        Integer quantity,
        String description,
        Long categoryId,
        String categoryName,
        Long brandId,
        String brandName,
        String skuCode,
        String colorName,
        String purpose,
        String purposeLabel,
        Integer weightGrams,
        BigDecimal origPrice,
        Integer salePercent,
        Integer soldPercent,
        Boolean isNew,
        String stockLabel,
        Integer cushionScore,
        Integer lightweightScore,
        Integer gripScore,
        Integer breathabilityScore,
        String swatchHex,
        String paletteJson,
        String imageMetaJson
) {}
