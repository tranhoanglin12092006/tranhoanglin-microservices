package com.example.inventory_service.repository;

import com.example.inventory_service.entity.ImportReceipt;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ImportReceiptRepository extends JpaRepository<ImportReceipt, Long> {
    List<ImportReceipt> findAllByOrderByCreatedAtDesc();
}
