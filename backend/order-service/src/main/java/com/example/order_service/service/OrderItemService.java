package com.example.order_service.service;

import com.example.order_service.entity.Order;
import com.example.order_service.entity.OrderItem;
import com.example.order_service.repository.OrderItemRepository;
import com.example.order_service.repository.OrderRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

@Service
public class OrderItemService {

    private final OrderItemRepository orderItemRepository;
    private final OrderRepository orderRepository;

    public OrderItemService(OrderItemRepository orderItemRepository, OrderRepository orderRepository) {
        this.orderItemRepository = orderItemRepository;
        this.orderRepository = orderRepository;
    }

    public List<OrderItem> getAll() {
        return orderItemRepository.findAll();
    }

    public OrderItem getById(Long id) {
        return orderItemRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "OrderItem not found with id: " + id));
    }

    public OrderItem create(OrderItem item) {
        validateAndResolveOrder(item);
        return orderItemRepository.save(item);
    }

    public OrderItem update(Long id, OrderItem details) {
        OrderItem existing = getById(id);
        validateAndResolveOrder(details);

        existing.setOrder(details.getOrder());
        existing.setProductId(details.getProductId());
        existing.setProductName(details.getProductName());
        existing.setQuantity(details.getQuantity());
        existing.setUnitPrice(details.getUnitPrice());
        return orderItemRepository.save(existing);
    }

    public void delete(Long id) {
        OrderItem existing = getById(id);
        orderItemRepository.delete(existing);
    }

    private void validateAndResolveOrder(OrderItem item) {
        if (item.getOrder() == null || item.getOrder().getId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Order id is required");
        }
        if (item.getProductId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Product id is required");
        }
        if (item.getProductName() == null || item.getProductName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Product name is required");
        }
        if (item.getQuantity() == null || item.getQuantity() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity must be > 0");
        }
        if (item.getUnitPrice() == null || item.getUnitPrice().compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unit price must be >= 0");
        }

        Order order = orderRepository.findById(item.getOrder().getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found with id: " + item.getOrder().getId()));
        item.setOrder(order);
    }
}
