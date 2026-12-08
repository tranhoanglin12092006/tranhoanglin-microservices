package com.example.customer_service.service;

import com.example.customer_service.dto.CustomerRequest;
import com.example.customer_service.dto.CustomerResponse;
import com.example.customer_service.entity.Customer;
import com.example.customer_service.exception.ResourceNotFoundException;
import com.example.customer_service.repository.CustomerRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class CustomerService {

    private final CustomerRepository repository;

    public CustomerService(CustomerRepository repository) {
        this.repository = repository;
    }

    private CustomerResponse toResponse(Customer c) {
        return new CustomerResponse(
                c.getId(), c.getFullName(), c.getEmail(), c.getPhone(),
                c.getTier(), c.getActive(), c.getCreatedAt()
        );
    }

    public List<CustomerResponse> getAll() {
        return repository.findAll().stream().map(this::toResponse).toList();
    }

    public CustomerResponse getById(Long id) {
        return toResponse(findOrThrow(id));
    }

    public CustomerResponse create(CustomerRequest request) {
        Customer customer = new Customer();
        customer.setFullName(request.fullName());
        customer.setEmail(request.email());
        customer.setPhone(request.phone());
        customer.setTier(request.tier() != null && !request.tier().isBlank() ? request.tier() : "STANDARD");
        customer.setActive(request.active() != null ? request.active() : true);
        customer.setCreatedAt(LocalDateTime.now());
        return toResponse(repository.save(customer));
    }

    public CustomerResponse update(Long id, CustomerRequest request) {
        Customer existing = findOrThrow(id);
        existing.setFullName(request.fullName());
        existing.setEmail(request.email());
        existing.setPhone(request.phone());
        if (request.tier() != null && !request.tier().isBlank()) {
            existing.setTier(request.tier());
        }
        if (request.active() != null) {
            existing.setActive(request.active());
        }
        return toResponse(repository.save(existing));
    }

    public void delete(Long id) {
        repository.delete(findOrThrow(id));
    }

    private Customer findOrThrow(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy khách hàng: " + id));
    }
}
