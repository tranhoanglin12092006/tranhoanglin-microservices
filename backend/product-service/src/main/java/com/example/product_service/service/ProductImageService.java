package com.example.product_service.service;

import com.example.product_service.dto.ProductImageRequest;
import com.example.product_service.dto.ProductImageResponse;
import com.example.product_service.entity.Product;
import com.example.product_service.entity.ProductImage;
import com.example.product_service.exception.ResourceNotFoundException;
import com.example.product_service.repository.ProductImageRepository;
import com.example.product_service.repository.ProductRepository;
import org.springframework.stereotype.Service;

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

    private ProductImageResponse toResponse(ProductImage image) {
        return new ProductImageResponse(
                image.getId(),
                image.getProduct().getId(),
                image.getProduct().getName(),
                image.getImageUrl()
        );
    }

    public List<ProductImageResponse> getAll() {
        return productImageRepository.findAll().stream().map(this::toResponse).toList();
    }

    public ProductImageResponse getById(Long id) {
        return toResponse(findOrThrow(id));
    }

    public ProductImageResponse create(ProductImageRequest request) {
        Product product = findProductOrThrow(request.productId());
        ProductImage image = new ProductImage();
        image.setProduct(product);
        image.setImageUrl(request.imageUrl());
        return toResponse(productImageRepository.save(image));
    }

    public ProductImageResponse update(Long id, ProductImageRequest request) {
        ProductImage existing = findOrThrow(id);
        Product product = findProductOrThrow(request.productId());
        existing.setProduct(product);
        existing.setImageUrl(request.imageUrl());
        return toResponse(productImageRepository.save(existing));
    }

    public void delete(Long id) {
        ProductImage existing = findOrThrow(id);
        productImageRepository.delete(existing);
    }

    private ProductImage findOrThrow(Long id) {
        return productImageRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy hình ảnh sản phẩm: " + id));
    }

    private Product findProductOrThrow(Long productId) {
        return productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm: " + productId));
    }
}
