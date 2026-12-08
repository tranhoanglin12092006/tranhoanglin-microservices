package com.example.promotion_service.controller;

import com.example.promotion_service.dto.VoucherApplyRequest;
import com.example.promotion_service.dto.VoucherApplyResponse;
import com.example.promotion_service.dto.VoucherRequest;
import com.example.promotion_service.dto.VoucherResponse;
import com.example.promotion_service.service.VoucherService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/promotions")
public class VoucherController {

    private final VoucherService service;

    public VoucherController(VoucherService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<List<VoucherResponse>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<VoucherResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @PostMapping
    public ResponseEntity<VoucherResponse> create(@Valid @RequestBody VoucherRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<VoucherResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody VoucherRequest request) {
        return ResponseEntity.ok(service.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/apply")
    public ResponseEntity<VoucherApplyResponse> apply(@Valid @RequestBody VoucherApplyRequest request) {
        return ResponseEntity.ok(service.applyVoucher(request));
    }

    @PostMapping("/release/{code}")
    public ResponseEntity<Void> release(@PathVariable String code) {
        service.releaseVoucher(code);
        return ResponseEntity.noContent().build();
    }
}
