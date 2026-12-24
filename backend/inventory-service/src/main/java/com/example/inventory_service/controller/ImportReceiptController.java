package com.example.inventory_service.controller;

import com.example.inventory_service.entity.ImportReceipt;
import com.example.inventory_service.entity.ImportReceiptItem;
import com.example.inventory_service.entity.Inventory;
import com.example.inventory_service.entity.InventoryTransaction;
import com.example.inventory_service.entity.Supplier;
import com.example.inventory_service.exception.ResourceNotFoundException;
import com.example.inventory_service.repository.ImportReceiptRepository;
import com.example.inventory_service.repository.InventoryRepository;
import com.example.inventory_service.repository.InventoryTransactionRepository;
import com.example.inventory_service.repository.SupplierRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/import-receipts")
public class ImportReceiptController {

    private final ImportReceiptRepository receiptRepository;
    private final SupplierRepository supplierRepository;
    private final InventoryRepository inventoryRepository;
    private final InventoryTransactionRepository txRepository;

    public ImportReceiptController(
            ImportReceiptRepository receiptRepository,
            SupplierRepository supplierRepository,
            InventoryRepository inventoryRepository,
            InventoryTransactionRepository txRepository) {
        this.receiptRepository = receiptRepository;
        this.supplierRepository = supplierRepository;
        this.inventoryRepository = inventoryRepository;
        this.txRepository = txRepository;
    }

    public record CreateItemDto(
            Long productId,
            String productName,
            Long variantId,
            String size,
            Integer quantity,
            BigDecimal unitCost
    ) {}

    public record CreateReceiptDto(
            String code,
            Long supplierId,
            String note,
            List<CreateItemDto> items
    ) {}

    @GetMapping
    public ResponseEntity<List<ImportReceipt>> getAll() {
        return ResponseEntity.ok(receiptRepository.findAllByOrderByCreatedAtDesc());
    }

    @PostMapping
    @Transactional
    public ResponseEntity<ImportReceipt> create(@RequestBody CreateReceiptDto request) {
        if (request.items() == null || request.items().isEmpty()) {
            throw new IllegalArgumentException("Phiếu nhập kho phải có ít nhất 1 dòng sản phẩm.");
        }

        Supplier supplier = null;
        if (request.supplierId() != null) {
            supplier = supplierRepository.findById(request.supplierId()).orElse(null);
        }

        String code = (request.code() != null && !request.code().isBlank())
                ? request.code().trim().toUpperCase()
                : "PNK-" + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyMMdd-HHmmss"));

        ImportReceipt receipt = new ImportReceipt();
        receipt.setCode(code);
        receipt.setSupplierId(supplier != null ? supplier.getId() : request.supplierId());
        receipt.setSupplierName(supplier != null ? supplier.getName() : "Nhà cung cấp lẻ");
        receipt.setNote(request.note());
        receipt.setCreatedAt(LocalDateTime.now());

        int totalQty = 0;
        BigDecimal totalAmount = BigDecimal.ZERO;

        for (CreateItemDto row : request.items()) {
            if (row.productId() == null || row.quantity() == null || row.quantity() <= 0) {
                throw new IllegalArgumentException("Mỗi dòng nhập phải chọn sản phẩm và số lượng > 0.");
            }
            BigDecimal unitCost = row.unitCost() != null && row.unitCost().compareTo(BigDecimal.ZERO) >= 0
                    ? row.unitCost()
                    : BigDecimal.ZERO;
            BigDecimal lineTotal = unitCost.multiply(BigDecimal.valueOf(row.quantity()));

            ImportReceiptItem item = new ImportReceiptItem();
            item.setReceipt(receipt);
            item.setProductId(row.productId());
            item.setProductName(row.productName() != null ? row.productName() : "Sản phẩm #" + row.productId());
            item.setVariantId(row.variantId());
            item.setSize(row.size());
            item.setQuantity(row.quantity());
            item.setUnitCost(unitCost);
            item.setLineTotal(lineTotal);
            receipt.getItems().add(item);

            totalQty += row.quantity();
            totalAmount = totalAmount.add(lineTotal);

            // Cộng tồn kho tổng vào inventories_db.inventories
            Inventory inv = inventoryRepository.findByProductId(row.productId()).orElse(null);
            if (inv == null) {
                inv = new Inventory();
                inv.setProductId(row.productId());
                inv.setVariantId(null);
                inv.setStockQuantity(row.quantity());
                inv.setReservedQuantity(0);
                inv.setMinThreshold(5);
                inv.setUpdatedAt(LocalDateTime.now());
            } else {
                inv.setStockQuantity(inv.getStockQuantity() + row.quantity());
                inv.setUpdatedAt(LocalDateTime.now());
            }
            inventoryRepository.save(inv);

            // Ghi lịch sử giao dịch IMPORT
            InventoryTransaction tx = new InventoryTransaction();
            tx.setProductId(row.productId());
            tx.setType("IMPORT");
            tx.setQuantity(row.quantity());
            tx.setNote("Phiếu nhập " + code
                    + (row.size() != null && !row.size().isBlank() ? " · Size " + row.size() : "")
                    + (supplier != null ? " · " + supplier.getName() : ""));
            tx.setCreatedAt(LocalDateTime.now());
            txRepository.save(tx);
        }

        receipt.setTotalQuantity(totalQty);
        receipt.setTotalAmount(totalAmount);
        return ResponseEntity.status(HttpStatus.CREATED).body(receiptRepository.save(receipt));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id) {
        ImportReceipt existing = receiptRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu nhập kho: " + id));
        receiptRepository.delete(existing);
        return ResponseEntity.ok(Map.of("message", "Đã xóa phiếu nhập " + existing.getCode()));
    }
}
