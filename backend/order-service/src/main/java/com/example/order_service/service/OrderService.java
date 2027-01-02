package com.example.order_service.service;

import com.example.order_service.client.CustomerClient;
import com.example.order_service.client.GhnClient;
import com.example.order_service.client.GoshipClient;
import com.example.order_service.client.InventoryClient;
import com.example.order_service.client.NotificationClient;
import com.example.order_service.client.PaymentClient;
import com.example.order_service.client.ProductClient;
import com.example.order_service.client.PromotionClient;
import com.example.order_service.config.OrderConstants;
import com.example.order_service.dto.CustomerResponse;
import com.example.order_service.dto.OrderItemRequest;
import com.example.order_service.dto.OrderNotificationEvent;
import com.example.order_service.dto.OrderRequest;
import com.example.order_service.dto.OrderResponse;
import com.example.order_service.dto.OrderUpdateRequest;
import com.example.order_service.dto.ProductResponse;
import com.example.order_service.dto.VoucherApplyResponse;
import com.example.order_service.entity.Order;
import com.example.order_service.entity.OrderItem;
import com.example.order_service.exception.ResourceNotFoundException;
import com.example.order_service.messaging.OrderNotificationProducer;
import com.example.order_service.repository.OrderRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class OrderService {

    private final OrderRepository repository;
    private final ProductClient productClient;
    private final CustomerClient customerClient;
    private final InventoryClient inventoryClient;
    private final PaymentClient paymentClient;
    private final PromotionClient promotionClient;
    private final NotificationClient notificationClient;
    private final OrderNotificationProducer orderNotificationProducer;
    private final GhnClient ghnClient;
    private final GoshipClient goshipClient;

    public OrderService(
            OrderRepository repository,
            ProductClient productClient,
            CustomerClient customerClient,
            InventoryClient inventoryClient,
            PaymentClient paymentClient,
            PromotionClient promotionClient,
            NotificationClient notificationClient,
            OrderNotificationProducer orderNotificationProducer,
            GhnClient ghnClient,
            GoshipClient goshipClient) {
        this.repository = repository;
        this.productClient = productClient;
        this.customerClient = customerClient;
        this.inventoryClient = inventoryClient;
        this.paymentClient = paymentClient;
        this.promotionClient = promotionClient;
        this.notificationClient = notificationClient;
        this.orderNotificationProducer = orderNotificationProducer;
        this.ghnClient = ghnClient;
        this.goshipClient = goshipClient;
    }

    public ProductResponse getProduct(Long productId) {
        return productClient.getById(productId);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getAll() {
        return repository.findAll().stream().map(this::toResponse).toList();
    }

    public Page<OrderResponse> search(String keyword, String status, Long customerId, Pageable pageable) {
        String normalizedKeyword = (keyword != null && !keyword.isBlank()) ? keyword.trim() : null;
        String normalizedStatus = (status != null && !status.isBlank()) ? status.trim().toUpperCase() : null;
        return repository.search(normalizedKeyword, normalizedStatus, customerId, pageable)
                .map(this::toResponse);
    }

    public OrderResponse getById(Long id) {
        return toResponse(findOrThrow(id));
    }

    @Transactional
    public OrderResponse createOrder(OrderRequest request) {
        String customerName = request.customerName();
        String phone = request.phone();
        Long customerId = request.customerId();

        if (customerId != null) {
            CustomerResponse customer = customerClient.getById(customerId);
            if (customer != null) {
                if (customerName == null || customerName.isBlank()) {
                    customerName = customer.fullName();
                }
                if (phone == null || phone.isBlank()) {
                    phone = customer.phone();
                }
            }
        }

        Order order = new Order();
        order.setCustomerId(customerId != null ? customerId : 1L);
        order.setCustomerName(customerName != null && !customerName.isBlank() ? customerName : "Khách lẻ");
        order.setShippingAddress(
                request.shippingAddress() != null && !request.shippingAddress().isBlank()
                        ? request.shippingAddress()
                        : "Chưa cập nhật"
        );
        order.setPhone(phone != null && !phone.isBlank() ? phone : "0000000000");
        order.setStatus(OrderConstants.STATUS_PENDING);
        order.setCreatedAt(LocalDateTime.now());

        BigDecimal totalAmount = BigDecimal.ZERO;

        for (OrderItemRequest itemReq : request.items()) {
            ProductResponse product = productClient.getById(itemReq.productId());
            if (product == null || product.price() == null) {
                throw new ResourceNotFoundException("Không tìm thấy thông tin giá sản phẩm: " + itemReq.productId());
            }

            String itemSize = (itemReq.size() != null && !itemReq.size().isBlank()) ? itemReq.size().trim() : null;
            String itemColor = (itemReq.color() != null && !itemReq.color().isBlank()) ? itemReq.color().trim() : null;
            inventoryClient.reserve(product.id(), itemReq.quantity(),
                    itemSize != null
                            ? "Giữ hàng cho đơn mới (size " + itemSize + (itemColor != null ? ", màu " + itemColor : "") + ")"
                            : "Giữ hàng cho đơn mới");

            if (itemSize != null) {
                try {
                    productClient.adjustVariantStock(product.id(), itemSize, itemColor, -itemReq.quantity());
                } catch (Exception ex) {
                    inventoryClient.release(product.id(), itemReq.quantity(),
                            "Hoàn giữ hàng do lỗi trừ tồn kho size " + itemSize);
                    throw new IllegalArgumentException(
                            "Không thể trừ tồn kho size " + itemSize
                                    + (itemColor != null ? " · màu " + itemColor : "")
                                    + " cho sản phẩm " + product.name() + ": " + ex.getMessage());
                }
            }

            BigDecimal amount = product.price().multiply(BigDecimal.valueOf(itemReq.quantity()));
            totalAmount = totalAmount.add(amount);

            OrderItem orderItem = new OrderItem();
            orderItem.setOrder(order);
            orderItem.setProductId(product.id());
            orderItem.setProductName(product.name());
            orderItem.setQuantity(itemReq.quantity());
            orderItem.setSize(itemSize);
            orderItem.setColor(itemColor);
            orderItem.setUnitPrice(product.price());
            order.getOrderItems().add(orderItem);
        }

        if (request.voucherCode() != null && !request.voucherCode().isBlank()) {
            VoucherApplyResponse voucherRes = promotionClient.applyVoucher(request.voucherCode(), totalAmount);
            if (voucherRes != null && voucherRes.finalAmount() != null) {
                totalAmount = voucherRes.finalAmount();
            }
        }

        order.setTotalAmount(totalAmount);
        Order saved = repository.save(order);

        if (request.paymentMethodId() != null) {
            paymentClient.createPayment(saved.getId(), request.paymentMethodId(), saved.getTotalAmount());
        }

        sendOrderNotificationAfterCommit(new OrderNotificationEvent(
                saved.getCustomerId(),
                saved.getId(),
                OrderConstants.NOTIF_TYPE_ORDER_STATUS,
                OrderConstants.NOTIF_CHANNEL_EMAIL,
                "Đặt hàng thành công #" + saved.getId(),
                "Đơn hàng #" + saved.getId() + " đã được tạo với tổng tiền " + saved.getTotalAmount() + " đ."
        ));

        return toResponse(saved);
    }

    private static final java.util.Map<String, java.util.Set<String>> ALLOWED_TRANSITIONS = java.util.Map.of(
            "PENDING", java.util.Set.of("CONFIRMED", "CANCELLED"),
            "CONFIRMED", java.util.Set.of("PACKING", "SHIPPING", "CANCELLED"),
            "PACKING", java.util.Set.of("SHIPPING", "CANCELLED"),
            "SHIPPING", java.util.Set.of("DELIVERED", "COMPLETED"),
            "DELIVERED", java.util.Set.of(),
            "COMPLETED", java.util.Set.of(),
            "CANCELLED", java.util.Set.of()
    );

    private void validateStatusTransition(String oldStatus, String newStatus) {
        String from = oldStatus == null ? "PENDING" : oldStatus.trim().toUpperCase();
        String to = newStatus == null ? "" : newStatus.trim().toUpperCase();
        if (from.equals(to)) return;

        if ("CANCELLED".equals(from)) {
            throw new IllegalArgumentException("Đơn hàng đã hủy không được phép thay đổi trạng thái nữa.");
        }
        if ("DELIVERED".equals(from) || "COMPLETED".equals(from)) {
            throw new IllegalArgumentException("Đơn hàng đã hoàn tất không được phép thay đổi trạng thái nữa.");
        }

        java.util.Set<String> allowed = ALLOWED_TRANSITIONS.getOrDefault(from, java.util.Set.of());
        if (!allowed.contains(to)) {
            throw new IllegalArgumentException(
                    "Không thể chuyển trạng thái đơn hàng từ " + from + " sang " + to + "."
            );
        }
    }

    @Transactional
    public OrderResponse update(Long id, OrderUpdateRequest request) {
        Order existing = findOrThrow(id);
        String oldStatus = existing.getStatus();
        String newStatus = request.status().trim().toUpperCase();

        validateStatusTransition(oldStatus, newStatus);

        if (request.customerName() != null && !request.customerName().isBlank()) {
            existing.setCustomerName(request.customerName());
        }
        if (request.shippingAddress() != null && !request.shippingAddress().isBlank()) {
            existing.setShippingAddress(request.shippingAddress());
        }
        if (request.phone() != null && !request.phone().isBlank()) {
            existing.setPhone(request.phone());
        }
        existing.setStatus(newStatus);

        if (OrderConstants.STATUS_CANCELLED.equals(newStatus) && !OrderConstants.STATUS_CANCELLED.equals(oldStatus)) {
            for (OrderItem item : existing.getOrderItems()) {
                if (item.getSize() != null && !item.getSize().isBlank()) {
                    productClient.adjustVariantStock(item.getProductId(), item.getSize(), item.getColor(), item.getQuantity());
                }
                inventoryClient.release(item.getProductId(), item.getQuantity(), "Hoàn hàng do hủy đơn #" + id);
            }
            if (existing.getGhnOrderCode() != null && !existing.getGhnOrderCode().isBlank()) {
                try {
                    java.util.Map<String, Object> ghnCancel = ghnClient.cancelOrder(List.of(existing.getGhnOrderCode().trim()));
                    if (!Boolean.TRUE.equals(ghnCancel.get("ok"))) {
                        System.err.println("[OrderService] GHN từ chối hủy đơn #" + id + " (" + existing.getGhnOrderCode() + "): " + ghnCancel.get("message"));
                    }
                } catch (Exception ex) {
                    System.err.println("[OrderService] Lỗi gọi GHN hủy đơn #" + id + ": " + ex.getMessage());
                }
            }
            if (existing.getGoshipOrderCode() != null && !existing.getGoshipOrderCode().isBlank()) {
                try {
                    java.util.Map<String, Object> gsCancel = goshipClient.cancelShipment(existing.getGoshipOrderCode().trim());
                    if (!Boolean.TRUE.equals(gsCancel.get("ok"))) {
                        System.err.println("[OrderService] Goship từ chối hủy đơn #" + id + " (" + existing.getGoshipOrderCode() + "): " + gsCancel.get("message"));
                    }
                } catch (Exception ex) {
                    System.err.println("[OrderService] Lỗi gọi Goship hủy đơn #" + id + ": " + ex.getMessage());
                }
            }
        }

        boolean wasCompleted = "DELIVERED".equals(oldStatus) || "COMPLETED".equals(oldStatus);
        boolean isCompleted = "DELIVERED".equals(newStatus) || "COMPLETED".equals(newStatus);
        if (isCompleted && !wasCompleted) {
            for (OrderItem item : existing.getOrderItems()) {
                inventoryClient.commit(item.getProductId(), item.getQuantity(), "Chốt xuất kho giao hàng thành công đơn #" + id);
            }
        }

        Order saved = repository.save(existing);

        if (!newStatus.equals(oldStatus)) {
            sendOrderNotificationAfterCommit(new OrderNotificationEvent(
                    saved.getCustomerId(),
                    saved.getId(),
                    OrderConstants.NOTIF_TYPE_ORDER_STATUS,
                    OrderConstants.NOTIF_CHANNEL_EMAIL,
                    "Cập nhật đơn hàng #" + saved.getId(),
                    "Đơn hàng #" + saved.getId() + " đã chuyển sang trạng thái " + newStatus + "."
            ));
        }

        return toResponse(saved);
    }

    private void sendOrderNotificationAfterCommit(OrderNotificationEvent event) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            orderNotificationProducer.sendOrderNotification(event);
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                orderNotificationProducer.sendOrderNotification(event);
            }
        });
    }

    public void delete(Long id) {
        Order existing = findOrThrow(id);
        String st = existing.getStatus() == null ? "" : existing.getStatus().toUpperCase();
        if (!"PENDING".equals(st) && !"CANCELLED".equals(st)) {
            throw new IllegalArgumentException(
                    "Chỉ được phép xóa đơn hàng đang Chờ xử lý (PENDING) hoặc Đã hủy (CANCELLED)."
            );
        }
        repository.delete(existing);
    }

    private Order findOrThrow(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng: " + id));
    }

    @Transactional
    public void saveGhnOrderCode(Long id, String orderCode) {
        Order order = findOrThrow(id);
        order.setGhnOrderCode(orderCode);
        repository.save(order);
    }

    @Transactional
    public void saveGoshipOrderCode(Long id, String shipmentId) {
        Order order = findOrThrow(id);
        order.setGoshipOrderCode(shipmentId);
        repository.save(order);
    }

    public java.util.Optional<OrderResponse> findByGhnOrderCode(String code) {
        if (code == null || code.isBlank()) return java.util.Optional.empty();
        return repository.findFirstByGhnOrderCodeIgnoreCase(code.trim()).map(this::toResponse);
    }

    public java.util.Optional<OrderResponse> findByGoshipOrderCode(String code) {
        if (code == null || code.isBlank()) return java.util.Optional.empty();
        return repository.findFirstByGoshipOrderCodeIgnoreCase(code.trim()).map(this::toResponse);
    }

    /**
     * Đồng bộ trạng thái từ hãng vận chuyển (GHN / Goship) về đơn hàng nội bộ.
     * Bỏ qua chuyển lùi hoặc đơn đã khóa (DELIVERED/COMPLETED/CANCELLED).
     */
    @Transactional
    public OrderResponse applyCarrierStatus(Long id, String targetStatus, String carrierLabel) {
        Order existing = findOrThrow(id);
        String oldStatus = existing.getStatus() == null ? "PENDING" : existing.getStatus().trim().toUpperCase();
        String newStatus = targetStatus == null ? "" : targetStatus.trim().toUpperCase();
        if (newStatus.isBlank() || oldStatus.equals(newStatus)) {
            return toResponse(existing);
        }
        if ("CANCELLED".equals(oldStatus) || "DELIVERED".equals(oldStatus) || "COMPLETED".equals(oldStatus)) {
            return toResponse(existing);
        }

        existing.setStatus(newStatus);
        if (OrderConstants.STATUS_CANCELLED.equals(newStatus)) {
            for (OrderItem item : existing.getOrderItems()) {
                if (item.getSize() != null && !item.getSize().isBlank()) {
                    productClient.adjustVariantStock(item.getProductId(), item.getSize(), item.getColor(), item.getQuantity());
                }
                inventoryClient.release(item.getProductId(), item.getQuantity(), "Hoàn hàng do hủy từ " + carrierLabel + " đơn #" + id);
            }
        } else if ("DELIVERED".equals(newStatus) || "COMPLETED".equals(newStatus)) {
            for (OrderItem item : existing.getOrderItems()) {
                inventoryClient.commit(item.getProductId(), item.getQuantity(), "Chốt xuất kho giao thành công từ " + carrierLabel + " đơn #" + id);
            }
        }
        Order saved = repository.save(existing);

        sendOrderNotificationAfterCommit(new OrderNotificationEvent(
                saved.getCustomerId(),
                saved.getId(),
                OrderConstants.NOTIF_TYPE_ORDER_STATUS,
                OrderConstants.NOTIF_CHANNEL_EMAIL,
                "Cập nhật đơn hàng #" + saved.getId() + " (" + carrierLabel + ")",
                "Đơn hàng #" + saved.getId() + " đã đồng bộ từ " + carrierLabel + " sang trạng thái " + newStatus + "."
        ));
        return toResponse(saved);
    }

    /**
     * Xử lý sự kiện thanh toán VNPay / SePay từ payment-service qua RabbitMQ.
     * - PAID + đơn đang PENDING → tự động xác nhận đơn sang CONFIRMED và bắn thông báo.
     * - FAILED / CANCELLED → giữ nguyên đơn để khách có thể thanh toán lại, chỉ gửi thông báo IN_APP.
     * - An toàn idempotent nếu đơn đã được xác nhận hoặc đã giao/hủy.
     */
    @Transactional
    public OrderResponse applyPaymentStatusEvent(
            Long orderId,
            String provider,
            String paymentStatus,
            String transactionCode,
            String detailMessage) {
        Order existing = findOrThrow(orderId);
        String oldStatus = existing.getStatus() == null ? OrderConstants.STATUS_PENDING : existing.getStatus().trim().toUpperCase();
        String pStatus = paymentStatus == null ? "" : paymentStatus.trim().toUpperCase();
        String providerLabel = (provider == null || provider.isBlank()) ? "PAYMENT" : provider.trim().toUpperCase();
        String txnInfo = (transactionCode != null && !transactionCode.isBlank()) ? " (Mã GD: " + transactionCode + ")" : "";

        if ("PAID".equals(pStatus)) {
            if (OrderConstants.STATUS_PENDING.equals(oldStatus)) {
                existing.setStatus("CONFIRMED");
                Order saved = repository.save(existing);
                sendOrderNotificationAfterCommit(new OrderNotificationEvent(
                        saved.getCustomerId(),
                        saved.getId(),
                        OrderConstants.NOTIF_TYPE_ORDER_STATUS,
                        OrderConstants.NOTIF_CHANNEL_EMAIL,
                        "Thanh toán " + providerLabel + " thành công đơn #" + saved.getId(),
                        "Đơn hàng #" + saved.getId() + " đã thanh toán qua " + providerLabel + txnInfo + " và được tự động xác nhận (CONFIRMED)."
                ));
                return toResponse(saved);
            }
            return toResponse(existing);
        }

        if ("FAILED".equals(pStatus) || "CANCELLED".equals(pStatus)) {
            String msg = (detailMessage != null && !detailMessage.isBlank())
                    ? detailMessage
                    : ("Thanh toán qua " + providerLabel + " chưa hoàn tất.");
            sendOrderNotificationAfterCommit(new OrderNotificationEvent(
                    existing.getCustomerId(),
                    existing.getId(),
                    OrderConstants.NOTIF_TYPE_ORDER_STATUS,
                    "IN_APP",
                    "Thanh toán " + providerLabel + " " + ("CANCELLED".equals(pStatus) ? "đã hủy" : "thất bại") + " đơn #" + existing.getId(),
                    msg + txnInfo
            ));
        }
        return toResponse(existing);
    }

    private OrderResponse toResponse(Order order) {
        List<OrderResponse.OrderItemSummary> itemSummaries = order.getOrderItems()
                .stream()
                .map(item -> new OrderResponse.OrderItemSummary(
                        item.getId(),
                        item.getProductId(),
                        item.getProductName(),
                        item.getQuantity(),
                        item.getUnitPrice(),
                        item.getSize(),
                        item.getColor()
                ))
                .toList();

        return new OrderResponse(
                order.getId(),
                order.getCustomerId(),
                order.getTotalAmount(),
                order.getStatus(),
                order.getCreatedAt(),
                order.getCustomerName(),
                order.getShippingAddress(),
                order.getPhone(),
                order.getGhnOrderCode(),
                order.getGoshipOrderCode(),
                itemSummaries
        );
    }
}
