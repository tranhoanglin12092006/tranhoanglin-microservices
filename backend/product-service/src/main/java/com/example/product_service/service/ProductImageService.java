package com.example.product_service.service;

import com.example.product_service.entity.Product;
import com.example.product_service.entity.ProductImage;
import com.example.product_service.repository.ProductImageRepository;
import com.example.product_service.repository.ProductRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ProductImageService {

    private final ProductImageRepository productImageRepository;
    private final ProductRepository productRepository;

    public ProductImageService(
            ProductImageRepository productImageRepository,
            ProductRepository productRepository) {
        this.productImageRepository = productImageRepository;
        this.productRepository = productRepository;
    }

    public List<ProductImage> getAll() {
        return productImageRepository.findAll();
    }

    public ProductImage getById(Long id) {
        return productImageRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "ProductImage not found with id: " + id));
    }

    public ProductImage create(ProductImage productImage) {
        validateAndResolveProduct(productImage);
        return productImageRepository.save(productImage);
    }

    public ProductImage update(Long id, ProductImage details) {
        ProductImage existing = getById(id);
        validateAndResolveProduct(details);

        existing.setProduct(details.getProduct());
        existing.setImageUrl(details.getImageUrl());
        return productImageRepository.save(existing);
    }

    public void delete(Long id) {
        ProductImage existing = getById(id);
        productImageRepository.delete(existing);
    }

    private void validateAndResolveProduct(ProductImage productImage) {
        if (productImage.getImageUrl() == null || productImage.getImageUrl().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Image URL is required");
        }
        if (productImage.getProduct() == null || productImage.getProduct().getId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Product id is required");
        }
        Product product = productRepository.findById(productImage.getProduct().getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Product not found with id: " + productImage.getProduct().getId()));
        productImage.setProduct(product);
    }
}
