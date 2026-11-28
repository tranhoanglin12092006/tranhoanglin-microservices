package com.example.order_service.service;

import com.example.order_service.entity.Cart;
import com.example.order_service.entity.CartItem;
import com.example.order_service.repository.CartRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class CartService {

    private final CartRepository repository;

    public CartService(CartRepository repository) {
        this.repository = repository;
    }

    public List<Cart> getAll() {
        return repository.findAll();
    }

    public Cart getById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Cart not found with id: " + id));
    }

    public Cart create(Cart cart) {
        if (cart.getCustomerId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Customer id is required");
        }
        if (cart.getCreatedAt() == null) {
            cart.setCreatedAt(LocalDateTime.now());
        }
        if (cart.getCartItems() != null) {
            for (CartItem item : cart.getCartItems()) {
                item.setCart(cart);
            }
        }
        return repository.save(cart);
    }

    public Cart update(Long id, Cart details) {
        Cart existing = getById(id);
        if (details.getCustomerId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Customer id is required");
        }
        existing.setCustomerId(details.getCustomerId());
        return repository.save(existing);
    }

    public void delete(Long id) {
        Cart existing = getById(id);
        repository.delete(existing);
    }
}
