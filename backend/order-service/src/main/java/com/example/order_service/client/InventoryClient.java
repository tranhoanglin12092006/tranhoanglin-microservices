package com.example.order_service.client;

import com.example.order_service.dto.InventoryTransactionRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class InventoryClient {

    private final RestClient restClient;

    public InventoryClient(
            @LoadBalanced RestClient.Builder builder,
            @Value("${services.inventory.url}") String url
    ) {
        this.restClient = builder.baseUrl(url).build();
    }

    public void reserve(Long productId, Integer quantity, String note) {
        RetryUtil.executeVoid("inventory-service#reserve(" + productId + ")", () ->
                restClient.post()
                        .uri("/api/inventory-transactions")
                        .body(new InventoryTransactionRequest(productId, "RESERVE", quantity, note))
                        .retrieve()
                        .toBodilessEntity()
        );
    }

    public void release(Long productId, Integer quantity, String note) {
        RetryUtil.executeVoid("inventory-service#release(" + productId + ")", () ->
                restClient.post()
                        .uri("/api/inventory-transactions")
                        .body(new InventoryTransactionRequest(productId, "RELEASE", quantity, note))
                        .retrieve()
                        .toBodilessEntity()
        );
    }

    public void commit(Long productId, Integer quantity, String note) {
        RetryUtil.executeVoid("inventory-service#commit(" + productId + ")", () ->
                restClient.post()
                        .uri("/api/inventory-transactions")
                        .body(new InventoryTransactionRequest(productId, "COMMIT", quantity, note))
                        .retrieve()
                        .toBodilessEntity()
        );
    }
}
