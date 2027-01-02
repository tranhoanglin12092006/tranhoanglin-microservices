package com.example.order_service.client;

import com.example.order_service.dto.ProductResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class ProductClient {

    private final RestClient restClient;

    public ProductClient(
            @LoadBalanced RestClient.Builder builder,
            @Value("${services.product.url}") String url
    ) {
        this.restClient = builder
                .baseUrl(url)
                .build();
    }

    public ProductResponse getById(Long id) {
        return RetryUtil.execute("product-service#getById(" + id + ")", () ->
                restClient.get()
                        .uri("/api/products/{id}", id)
                        .retrieve()
                        .body(ProductResponse.class)
        );
    }

    public void adjustVariantStock(Long productId, String size, int delta) {
        adjustVariantStock(productId, size, null, delta);
    }

    public void adjustVariantStock(Long productId, String size, String color, int delta) {
        if (size == null || size.isBlank() || delta == 0) return;
        RetryUtil.executeVoid("product-service#adjustVariantStock(" + productId + ")", () ->
                restClient.patch()
                        .uri(uriBuilder -> {
                            var b = uriBuilder
                                    .path("/api/products/{id}/variants/stock")
                                    .queryParam("size", size.trim())
                                    .queryParam("delta", delta);
                            if (color != null && !color.isBlank()) {
                                b.queryParam("color", color.trim());
                            }
                            return b.build(productId);
                        })
                        .retrieve()
                        .toBodilessEntity()
        );
    }
}
