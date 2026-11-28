package com.example.product_service.service;

import com.example.product_service.entity.Brand;
import com.example.product_service.repository.BrandRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class BrandService {

    private final BrandRepository repository;

    public BrandService(BrandRepository repository) {
        this.repository = repository;
    }

    public List<Brand> getAll() {
        return repository.findAll();
    }

    public Brand getById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Brand not found with id: " + id));
    }

    public Brand create(Brand brand) {
        if (brand.getName() == null || brand.getName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Brand name is required");
        }
        return repository.save(brand);
    }

    public Brand update(Long id, Brand details) {
        Brand existing = getById(id);
        if (details.getName() == null || details.getName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Brand name is required");
        }
        existing.setName(details.getName());
        existing.setDescription(details.getDescription());
        return repository.save(existing);
    }

    public void delete(Long id) {
        Brand existing = getById(id);
        repository.delete(existing);
    }
}
