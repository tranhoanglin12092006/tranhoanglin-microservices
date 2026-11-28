package com.example.product_service.service;

import com.example.product_service.entity.Category;
import com.example.product_service.repository.CategoryRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class CategoryService {

    private final CategoryRepository repository;

    public CategoryService(CategoryRepository repository) {
        this.repository = repository;
    }

    public List<Category> getAll() {
        return repository.findAll();
    }

    public Category getById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found with id: " + id));
    }

    public Category create(Category category) {
        if (category.getName() == null || category.getName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category name is required");
        }
        return repository.save(category);
    }

    public Category update(Long id, Category details) {
        Category existing = getById(id);
        if (details.getName() == null || details.getName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category name is required");
        }
        existing.setName(details.getName());
        existing.setDescription(details.getDescription());
        return repository.save(existing);
    }

    public void delete(Long id) {
        Category existing = getById(id);
        repository.delete(existing);
    }
}
