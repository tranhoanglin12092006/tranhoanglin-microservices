package com.example.inventory_service.service;

import com.example.inventory_service.dto.InventoryTransactionRequest;
import com.example.inventory_service.dto.InventoryTransactionResponse;
import com.example.inventory_service.entity.Inventory;
import com.example.inventory_service.entity.InventoryTransaction;
import com.example.inventory_service.exception.ResourceNotFoundException;
import com.example.inventory_service.repository.InventoryRepository;
import com.example.inventory_service.repository.InventoryTransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class InventoryTransactionService {

    private final InventoryTransactionRepository transactionRepository;
    private final InventoryRepository inventoryRepository;

    public InventoryTransactionService(
            InventoryTransactionRepository transactionRepository,
            InventoryRepository inventoryRepository) {
        this.transactionRepository = transactionRepository;
        this.inventoryRepository = inventoryRepository;
    }

    private InventoryTransactionResponse toResponse(InventoryTransaction tx) {
        return new InventoryTransactionResponse(
                tx.getId(), tx.getProductId(), tx.getType(), tx.getQuantity(), tx.getNote(), tx.getCreatedAt()
        );
    }

    public List<InventoryTransactionResponse> getAll() {
        return transactionRepository.findAll().stream().map(this::toResponse).toList();
    }

    public InventoryTransactionResponse getById(Long id) {
        InventoryTransaction tx = transactionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy giao dịch kho: " + id));
        return toResponse(tx);
    }

    @Transactional
    public InventoryTransactionResponse create(InventoryTransactionRequest request) {
        Inventory inventory = inventoryRepository.findByProductId(request.productId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tồn kho cho sản phẩm: " + request.productId()));

        String type = request.type().trim().toUpperCase();
        int qty = request.quantity();
        int available = inventory.getStockQuantity() - inventory.getReservedQuantity();

        switch (type) {
            case "IMPORT" -> inventory.setStockQuantity(inventory.getStockQuantity() + qty);
            case "EXPORT" -> {
                if (available < qty) {
                    throw new IllegalArgumentException("Không đủ tồn kho khả dụng để xuất hàng");
                }
                inventory.setStockQuantity(inventory.getStockQuantity() - qty);
            }
            case "RESERVE" -> {
                if (available < qty) {
                    throw new IllegalArgumentException("Không đủ tồn kho khả dụng để giữ hàng");
                }
                inventory.setReservedQuantity(inventory.getReservedQuantity() + qty);
            }
            case "RELEASE" -> {
                int newReserved = Math.max(0, inventory.getReservedQuantity() - qty);
                inventory.setReservedQuantity(newReserved);
            }
            case "COMMIT" -> {
                // Chốt xuất kho khi giao hàng thành công: trừ cả tồn thực và số lượng đang giữ chỗ
                int newStock = Math.max(0, inventory.getStockQuantity() - qty);
                int newReserved = Math.max(0, inventory.getReservedQuantity() - qty);
                inventory.setStockQuantity(newStock);
                inventory.setReservedQuantity(newReserved);
            }
            default -> throw new IllegalArgumentException("Loại giao dịch không hợp lệ (chỉ nhận IMPORT, EXPORT, RESERVE, RELEASE, COMMIT)");
        }

        inventory.setUpdatedAt(LocalDateTime.now());
        inventoryRepository.save(inventory);

        // Đồng bộ lại số lượng khả dụng về cột products.quantity bên product-service (:8081)
        int syncedAvailable = Math.max(0, inventory.getStockQuantity() - inventory.getReservedQuantity());
        syncProductQuantityAsync(request.productId(), syncedAvailable);

        InventoryTransaction tx = new InventoryTransaction();
        tx.setProductId(request.productId());
        tx.setType(type);
        tx.setQuantity(qty);
        tx.setNote(request.note());
        tx.setCreatedAt(LocalDateTime.now());
        return toResponse(transactionRepository.save(tx));
    }

    private void syncProductQuantityAsync(Long productId, int quantity) {
        Thread t = new Thread(() -> {
            try {
                java.net.http.HttpClient client = java.net.http.HttpClient.newHttpClient();
                java.net.http.HttpRequest req = java.net.http.HttpRequest.newBuilder()
                        .uri(java.net.URI.create("http://localhost:8081/api/products/" + productId + "/quantity?value=" + quantity))
                        .method("PATCH", java.net.http.HttpRequest.BodyPublishers.noBody())
                        .timeout(java.time.Duration.ofSeconds(4))
                        .build();
                client.send(req, java.net.http.HttpResponse.BodyHandlers.discarding());
            } catch (Exception ignored) {
                // Giữ giao dịch kho thành công ngay cả khi product-service đang tạm khởi động lại
            }
        });
        t.setDaemon(true);
        t.start();
    }
}
