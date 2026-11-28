package com.example.order_service.service;

import com.example.order_service.entity.Cart;
import com.example.order_service.entity.CartItem;
import com.example.order_service.repository.CartItemRepository;
import com.example.order_service.repository.CartRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

@Service
public class CartItemService {

    private final CartItemRepository cartItemRepository;
    private final CartRepository cartRepository;

    public CartItemService(CartItemRepository cartItemRepository, CartRepository cartRepository) {
        this.cartItemRepository = cartItemRepository;
        this.cartRepository = cartRepository;
    }

    public List<CartItem> getAll() {
        return cartItemRepository.findAll();
    }

    public CartItem getById(Long id) {
        return cartItemRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "CartItem not found with id: " + id));
    }

    public CartItem create(CartItem item) {
        validateAndResolveCart(item);
        return cartItemRepository.save(item);
    }

    public CartItem update(Long id, CartItem details) {
        CartItem existing = getById(id);
        validateAndResolveCart(details);

        existing.setCart(details.getCart());
        existing.setProductId(details.getProductId());
        existing.setQuantity(details.getQuantity());
        existing.setUnitPrice(details.getUnitPrice());
        return cartItemRepository.save(existing);
    }

    public void delete(Long id) {
        CartItem existing = getById(id);
        cartItemRepository.delete(existing);
    }

    private void validateAndResolveCart(CartItem item) {
        if (item.getCart() == null || item.getCart().getId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cart id is required");
        }
        if (item.getProductId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Product id is required");
        }
        if (item.getQuantity() == null || item.getQuantity() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity must be > 0");
        }
        if (item.getUnitPrice() == null || item.getUnitPrice().compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unit price must be >= 0");
        }

        Cart cart = cartRepository.findById(item.getCart().getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Cart not found with id: " + item.getCart().getId()));
        item.setCart(cart);
    }
}
