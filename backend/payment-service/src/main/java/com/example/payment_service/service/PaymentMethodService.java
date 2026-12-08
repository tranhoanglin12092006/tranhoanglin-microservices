package com.example.payment_service.service;

import com.example.payment_service.dto.PaymentMethodRequest;
import com.example.payment_service.dto.PaymentMethodResponse;
import com.example.payment_service.entity.PaymentMethod;
import com.example.payment_service.exception.ResourceNotFoundException;
import com.example.payment_service.repository.PaymentMethodRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class PaymentMethodService {

    private final PaymentMethodRepository repository;

    public PaymentMethodService(PaymentMethodRepository repository) {
        this.repository = repository;
    }

    private PaymentMethodResponse toResponse(PaymentMethod m) {
        return new PaymentMethodResponse(m.getId(), m.getCode(), m.getName(), m.getActive());
    }

    public List<PaymentMethodResponse> getAll() {
        return repository.findAll().stream().map(this::toResponse).toList();
    }

    public PaymentMethodResponse getById(Long id) {
        return toResponse(findOrThrow(id));
    }

    public PaymentMethodResponse create(PaymentMethodRequest request) {
        PaymentMethod method = new PaymentMethod();
        method.setCode(request.code().trim().toUpperCase());
        method.setName(request.name());
        method.setActive(request.active() != null ? request.active() : true);
        return toResponse(repository.save(method));
    }

    public PaymentMethodResponse update(Long id, PaymentMethodRequest request) {
        PaymentMethod existing = findOrThrow(id);
        existing.setCode(request.code().trim().toUpperCase());
        existing.setName(request.name());
        if (request.active() != null) {
            existing.setActive(request.active());
        }
        return toResponse(repository.save(existing));
    }

    public void delete(Long id) {
        repository.delete(findOrThrow(id));
    }

    private PaymentMethod findOrThrow(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phương thức thanh toán: " + id));
    }
}
