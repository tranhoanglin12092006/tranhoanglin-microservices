package com.example.inventory_service.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record InventoryTransactionRequest(
        @NotNull(message = "Mã sản phẩm không được để trống")
        @Positive(message = "Mã sản phẩm phải lớn hơn 0")
        Long productId,

        @NotBlank(message = "Loại giao dịch không được để trống (IMPORT/EXPORT/RESERVE/RELEASE)")
        @Size(max = 30, message = "Loại giao dịch tối đa 30 ký tự")
        String type,

        @NotNull(message = "Số lượng không được để trống")
        @Min(value = 1, message = "Số lượng phải lớn hơn 0")
        Integer quantity,

        @Size(max = 500, message = "Ghi chú tối đa 500 ký tự")
        String note
) {}
