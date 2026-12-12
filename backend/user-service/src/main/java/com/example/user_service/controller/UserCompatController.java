package com.example.user_service.controller;

import com.example.user_service.dto.UserRequest;
import com.example.user_service.dto.UserResponse;
import com.example.user_service.entity.Role;
import com.example.user_service.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Endpoint tương thích ngược cho /api/customers và /api/employees
 * sau khi gộp customer-service + employee-service vào user-service.
 */
@RestController
@RequestMapping("/api")
public class UserCompatController {

    private final UserService service;

    public UserCompatController(UserService service) {
        this.service = service;
    }

    @GetMapping("/customers")
    public List<UserResponse> getCustomers() {
        return service.getCustomers();
    }

    @GetMapping("/customers/{id}")
    public UserResponse getCustomerById(@PathVariable Long id) {
        return service.getById(id);
    }

    @PostMapping("/customers")
    public ResponseEntity<UserResponse> createCustomer(@Valid @RequestBody UserRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request, Role.CUSTOMER));
    }

    @PutMapping("/customers/{id}")
    public UserResponse updateCustomer(@PathVariable Long id, @Valid @RequestBody UserRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/customers/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCustomer(@PathVariable Long id) {
        service.delete(id);
    }

    @GetMapping("/employees")
    public List<UserResponse> getEmployees() {
        return service.getEmployees();
    }

    @GetMapping("/employees/{id}")
    public UserResponse getEmployeeById(@PathVariable Long id) {
        return service.getById(id);
    }

    @PostMapping("/employees")
    public ResponseEntity<UserResponse> createEmployee(@Valid @RequestBody UserRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request, Role.EMPLOYEE));
    }

    @PutMapping("/employees/{id}")
    public UserResponse updateEmployee(@PathVariable Long id, @Valid @RequestBody UserRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/employees/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteEmployee(@PathVariable Long id) {
        service.delete(id);
    }
}
