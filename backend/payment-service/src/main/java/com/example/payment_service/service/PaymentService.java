package com.example.payment_service.service;

import com.example.payment_service.dto.PaymentRequest;
import com.example.payment_service.dto.PaymentResponse;
import com.example.payment_service.entity.Payment;
import com.example.payment_service.entity.PaymentMethod;
import com.example.payment_service.exception.ResourceNotFoundException;
import com.example.payment_service.repository.PaymentMethodRepository;
import com.example.payment_service.repository.PaymentRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final PaymentMethodRepository paymentMethodRepository;

    public PaymentService(
            PaymentRepository paymentRepository,
            PaymentMethodRepository paymentMethodRepository) {
        this.paymentRepository = paymentRepository;
        this.paymentMethodRepository = paymentMethodRepository;
    }

    private PaymentResponse toResponse(Payment p) {
        return new PaymentResponse(
                p.getId(),
                p.getOrderId(),
                p.getPaymentMethod().getId(),
                p.getPaymentMethod().getCode(),
                p.getPaymentMethod().getName(),
                p.getAmount(),
                p.getStatus(),
                p.getTransactionCode(),
                p.getPaidAt(),
                p.getCreatedAt()
        );
    }

    public List<PaymentResponse> getAll() {
        return paymentRepository.findAll().stream().map(this::toResponse).toList();
    }

    public PaymentResponse getById(Long id) {
        return toResponse(findOrThrow(id));
    }

    public PaymentResponse create(PaymentRequest request) {
        PaymentMethod method = findMethodOrThrow(request.paymentMethodId());
        String status = request.status() != null && !request.status().isBlank()
                ? request.status().trim().toUpperCase()
                : "PENDING";

        Payment payment = new Payment();
        payment.setOrderId(request.orderId());
        payment.setPaymentMethod(method);
        payment.setAmount(request.amount());
        payment.setStatus(status);
        payment.setTransactionCode(
                request.transactionCode() != null && !request.transactionCode().isBlank()
                        ? request.transactionCode()
                        : "TXN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase()
        );
        payment.setCreatedAt(LocalDateTime.now());
        if ("PAID".equals(status)) {
            payment.setPaidAt(LocalDateTime.now());
        }
        return toResponse(paymentRepository.save(payment));
    }

    public PaymentResponse update(Long id, PaymentRequest request) {
        Payment existing = findOrThrow(id);
        PaymentMethod method = findMethodOrThrow(request.paymentMethodId());

        existing.setOrderId(request.orderId());
        existing.setPaymentMethod(method);
        existing.setAmount(request.amount());
        if (request.status() != null && !request.status().isBlank()) {
            String newStatus = request.status().trim().toUpperCase();
            existing.setStatus(newStatus);
            if ("PAID".equals(newStatus) && existing.getPaidAt() == null) {
                existing.setPaidAt(LocalDateTime.now());
            }
        }
        if (request.transactionCode() != null && !request.transactionCode().isBlank()) {
            existing.setTransactionCode(request.transactionCode());
        }
        return toResponse(paymentRepository.save(existing));
    }

    public void delete(Long id) {
        paymentRepository.delete(findOrThrow(id));
    }

    private Payment findOrThrow(Long id) {
        return paymentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy giao dịch thanh toán: " + id));
    }

    private PaymentMethod findMethodOrThrow(Long methodId) {
        return paymentMethodRepository.findById(methodId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phương thức thanh toán: " + methodId));
    }
}
