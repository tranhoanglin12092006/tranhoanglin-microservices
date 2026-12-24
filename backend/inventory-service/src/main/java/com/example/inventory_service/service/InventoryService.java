package com.example.inventory_service.service;

import com.example.inventory_service.dto.InventoryRequest;
import com.example.inventory_service.dto.InventoryResponse;
import com.example.inventory_service.entity.Inventory;
import com.example.inventory_service.exception.ResourceNotFoundException;
import com.example.inventory_service.repository.InventoryRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class InventoryService {

    private final InventoryRepository repository;

    public InventoryService(InventoryRepository repository) {
        this.repository = repository;
    }

    private InventoryResponse toResponse(Inventory inv) {
        int available = Math.max(0, inv.getStockQuantity() - inv.getReservedQuantity());
        return new InventoryResponse(
                inv.getId(), inv.getProductId(), inv.getVariantId(), inv.getStockQuantity(),
                inv.getReservedQuantity(), available, inv.getMinThreshold(), inv.getUpdatedAt()
        );
    }

    public List<InventoryResponse> getAll() {
        return repository.findAll().stream().map(this::toResponse).toList();
    }

    public InventoryResponse getById(Long id) {
        return toResponse(findOrThrow(id));
    }

    public InventoryResponse getByProductId(Long productId) {
        Inventory inv = repository.findByProductId(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tồn kho cho sản phẩm: " + productId));
        return toResponse(inv);
    }

    public InventoryResponse create(InventoryRequest request) {
        Inventory inv = new Inventory();
        inv.setProductId(request.productId());
        inv.setVariantId(request.variantId());
        inv.setStockQuantity(request.stockQuantity());
        inv.setReservedQuantity(request.reservedQuantity() != null ? request.reservedQuantity() : 0);
        inv.setMinThreshold(request.minThreshold() != null ? request.minThreshold() : 5);
        inv.setUpdatedAt(LocalDateTime.now());
        return toResponse(repository.save(inv));
    }

    public InventoryResponse update(Long id, InventoryRequest request) {
        Inventory existing = findOrThrow(id);
        existing.setProductId(request.productId());
        if (request.variantId() != null) {
            existing.setVariantId(request.variantId());
        }
        existing.setStockQuantity(request.stockQuantity());
        if (request.reservedQuantity() != null) {
            existing.setReservedQuantity(request.reservedQuantity());
        }
        if (request.minThreshold() != null) {
            existing.setMinThreshold(request.minThreshold());
        }
        existing.setUpdatedAt(LocalDateTime.now());
        return toResponse(repository.save(existing));
    }

    public void delete(Long id) {
        repository.delete(findOrThrow(id));
    }

    private Inventory findOrThrow(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tồn kho: " + id));
    }
}
