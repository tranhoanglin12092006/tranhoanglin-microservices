package com.example.product_service.controller;

import com.example.product_service.dto.NewsRequest;
import com.example.product_service.dto.NewsResponse;
import com.example.product_service.service.NewsService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/news")
public class NewsController {

    private final NewsService service;

    public NewsController(NewsService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<List<NewsResponse>> getAll(
            @RequestParam(defaultValue = "false") boolean publishedOnly) {
        return ResponseEntity.ok(service.getAll(publishedOnly));
    }

    @GetMapping("/{id}")
    public ResponseEntity<NewsResponse> getById(
            @PathVariable Long id,
            @RequestParam(defaultValue = "false") boolean incrementViews) {
        return ResponseEntity.ok(service.getById(id, incrementViews));
    }

    @PostMapping
    public ResponseEntity<NewsResponse> create(@Valid @RequestBody NewsRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<NewsResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody NewsRequest request) {
        return ResponseEntity.ok(service.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
