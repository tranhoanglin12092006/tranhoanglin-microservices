package com.example.order_service.service;

import com.example.order_service.client.ProductClient;
import com.example.order_service.dto.OrderItemRequest;
import com.example.order_service.dto.OrderRequest;
import com.example.order_service.dto.OrderResponse;
import com.example.order_service.dto.ProductResponse;
import com.example.order_service.entity.Order;
import com.example.order_service.entity.OrderItem;
import com.example.order_service.exception.ResourceNotFoundException;
import com.example.order_service.repository.OrderRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class OrderService {

    private final OrderRepository repository;
    private final ProductClient productClient;

    public OrderService(OrderRepository repository, ProductClient productClient) {
        this.repository = repository;
        this.productClient = productClient;
    }

    public ProductResponse getProduct(Long productId) {
        return productClient.getById(productId);
    }

    public List<Order> getAll() {
        return repository.findAll();
    }

    public Order getById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng: " + id));
    }

    @Transactional
    public OrderResponse createOrder(OrderRequest request) {
        Order order = new Order();
        order.setCustomerId(request.customerId() != null ? request.customerId() : 1L);
        order.setCustomerName(
                request.customerName() != null && !request.customerName().isBlank()
                        ? request.customerName()
                        : "Khách lẻ"
        );
        order.setShippingAddress(
                request.shippingAddress() != null && !request.shippingAddress().isBlank()
                        ? request.shippingAddress()
                        : "Chưa cập nhật"
        );
        order.setPhone(
                request.phone() != null && !request.phone().isBlank()
                        ? request.phone()
                        : "0000000000"
        );
        order.setStatus("PENDING");
        order.setCreatedAt(LocalDateTime.now());

        BigDecimal totalAmount = BigDecimal.ZERO;

        for (OrderItemRequest itemReq : request.items()) {
            ProductResponse product = productClient.getById(itemReq.productId());
            if (product == null || product.price() == null) {
                throw new ResourceNotFoundException("Không tìm thấy thông tin giá sản phẩm: " + itemReq.productId());
            }

            BigDecimal amount = product.price().multiply(BigDecimal.valueOf(itemReq.quantity()));
            totalAmount = totalAmount.add(amount);

            OrderItem orderItem = new OrderItem();
            orderItem.setOrder(order);
            orderItem.setProductId(product.id());
            orderItem.setProductName(product.name());
            orderItem.setQuantity(itemReq.quantity());
            orderItem.setUnitPrice(product.price());
            order.getOrderItems().add(orderItem);
        }

        order.setTotalAmount(totalAmount);
        Order saved = repository.save(order);
        return toResponse(saved);
    }

    private OrderResponse toResponse(Order order) {
        List<OrderResponse.OrderItemSummary> itemSummaries = order.getOrderItems()
                .stream()
                .map(item -> new OrderResponse.OrderItemSummary(
                        item.getId(),
                        item.getProductId(),
                        item.getProductName(),
                        item.getQuantity(),
                        item.getUnitPrice()
                ))
                .toList();

        return new OrderResponse(
                order.getId(),
                order.getTotalAmount(),
                order.getStatus(),
                order.getCreatedAt(),
                order.getCustomerName(),
                order.getShippingAddress(),
                order.getPhone(),
                itemSummaries
        );
    }

    public Order create(Order order) {
        validateOrder(order);
        if (order.getCreatedAt() == null) {
            order.setCreatedAt(LocalDateTime.now());
        }
        if (order.getStatus() == null || order.getStatus().isBlank()) {
            order.setStatus("PENDING");
        }
        if (order.getOrderItems() != null) {
            for (OrderItem item : order.getOrderItems()) {
                item.setOrder(order);
            }
        }
        if (order.getTotalAmount() == null) {
            order.setTotalAmount(calculateTotal(order.getOrderItems()));
        }
        return repository.save(order);
    }

    public Order update(Long id, Order details) {
        Order existing = getById(id);
        validateOrder(details);

        existing.setCustomerId(details.getCustomerId());
        existing.setCustomerName(details.getCustomerName());
        existing.setShippingAddress(details.getShippingAddress());
        existing.setPhone(details.getPhone());
        existing.setStatus(details.getStatus() != null && !details.getStatus().isBlank() ? details.getStatus() : existing.getStatus());
        if (details.getTotalAmount() != null) {
            existing.setTotalAmount(details.getTotalAmount());
        }
        return repository.save(existing);
    }

    public void delete(Long id) {
        Order existing = getById(id);
        repository.delete(existing);
    }

    private void validateOrder(Order order) {
        if (order.getCustomerId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Customer id is required");
        }
        if (order.getCustomerName() == null || order.getCustomerName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Customer name is required");
        }
        if (order.getShippingAddress() == null || order.getShippingAddress().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Shipping address is required");
        }
        if (order.getPhone() == null || order.getPhone().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Phone is required");
        }
        if (order.getTotalAmount() != null && order.getTotalAmount().compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Total amount must be >= 0");
        }
    }

    private BigDecimal calculateTotal(List<OrderItem> items) {
        if (items == null || items.isEmpty()) {
            return BigDecimal.ZERO;
        }
        BigDecimal total = BigDecimal.ZERO;
        for (OrderItem item : items) {
            if (item.getUnitPrice() != null && item.getQuantity() != null) {
                total = total.add(item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())));
            }
        }
        return total;
    }
}
