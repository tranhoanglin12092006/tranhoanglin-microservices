package com.example.user_service.controller;

import com.example.user_service.dto.UserAddressRequest;
import com.example.user_service.dto.UserAddressResponse;
import com.example.user_service.service.UserAddressService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping({"/api/user-addresses", "/api/customer-addresses"})
public class UserAddressController {

    private final UserAddressService service;

    public UserAddressController(UserAddressService service) {
        this.service = service;
    }

    @GetMapping
    public List<UserAddressResponse> getAll(@RequestParam(required = false) Long userId) {
        return service.getAll(userId);
    }

    @GetMapping("/{id}")
    public UserAddressResponse getById(@PathVariable Long id) {
        return service.getById(id);
    }

    @PostMapping
    public ResponseEntity<UserAddressResponse> create(@Valid @RequestBody UserAddressRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }

    @PutMapping("/{id}")
    public UserAddressResponse update(@PathVariable Long id, @Valid @RequestBody UserAddressRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
