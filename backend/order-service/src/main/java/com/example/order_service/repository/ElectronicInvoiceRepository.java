package com.example.order_service.repository;

import com.example.order_service.entity.ElectronicInvoice;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ElectronicInvoiceRepository extends JpaRepository<ElectronicInvoice, Long> {
    Optional<ElectronicInvoice> findByOrderId(Long orderId);
    List<ElectronicInvoice> findAllByOrderByIdDesc();
}
