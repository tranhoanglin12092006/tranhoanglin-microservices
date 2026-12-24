package com.example.inventory_service.controller;

import com.example.inventory_service.entity.Supplier;
import com.example.inventory_service.exception.ResourceNotFoundException;
import com.example.inventory_service.repository.SupplierRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/suppliers")
public class SupplierController {

    private final SupplierRepository repository;

    public SupplierController(SupplierRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public ResponseEntity<List<Supplier>> getAll() {
        return ResponseEntity.ok(repository.findAll());
    }

    @PostMapping
    public ResponseEntity<Supplier> create(@RequestBody Supplier request) {
        if (request.getName() == null || request.getName().isBlank()) {
            throw new IllegalArgumentException("Tên nhà cung cấp không được để trống.");
        }
        String name = request.getName().trim();
        if (repository.existsByNameIgnoreCase(name)) {
            throw new IllegalArgumentException("Nhà cung cấp \"" + name + "\" đã tồn tại.");
        }
        Supplier s = new Supplier();
        s.setName(name);
        s.setPhone(request.getPhone());
        s.setEmail(request.getEmail());
        s.setAddress(request.getAddress());
        s.setNote(request.getNote());
        s.setActive(request.getActive() != null ? request.getActive() : Boolean.TRUE);
        s.setCreatedAt(LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.CREATED).body(repository.save(s));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Supplier> update(@PathVariable Long id, @RequestBody Supplier request) {
        Supplier existing = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhà cung cấp: " + id));
        if (request.getName() == null || request.getName().isBlank()) {
            throw new IllegalArgumentException("Tên nhà cung cấp không được để trống.");
        }
        existing.setName(request.getName().trim());
        existing.setPhone(request.getPhone());
        existing.setEmail(request.getEmail());
        existing.setAddress(request.getAddress());
        existing.setNote(request.getNote());
        if (request.getActive() != null) {
            existing.setActive(request.getActive());
        }
        return ResponseEntity.ok(repository.save(existing));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        Supplier existing = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhà cung cấp: " + id));
        repository.delete(existing);
        return ResponseEntity.noContent().build();
    }
}
