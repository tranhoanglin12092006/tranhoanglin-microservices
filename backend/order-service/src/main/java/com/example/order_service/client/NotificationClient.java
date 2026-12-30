package com.example.order_service.client;

import com.example.order_service.dto.NotificationRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class NotificationClient {

    private final RestClient restClient;

    public NotificationClient(
            @LoadBalanced RestClient.Builder builder,
            @Value("${services.notification.url}") String url
    ) {
        this.restClient = builder.baseUrl(url).build();
    }

    public void sendOrderNotification(Long customerId, Long orderId, String title, String message) {
        try {
            restClient.post()
                    .uri("/api/notifications")
                    .body(new NotificationRequest(customerId, orderId, "ORDER_STATUS", "IN_APP", title, message))
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception ignored) {
            // Best-effort notification: do not fail order creation/update if notification-service is offline
        }
    }
}
