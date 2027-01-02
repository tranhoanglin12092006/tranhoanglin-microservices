package com.example.order_service.client;

import com.example.order_service.dto.PaymentRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;

@Component
public class PaymentClient {

    private final RestClient restClient;

    public PaymentClient(
            @LoadBalanced RestClient.Builder builder,
            @Value("${services.payment.url}") String url
    ) {
        this.restClient = builder.baseUrl(url).build();
    }

    public void createPayment(Long orderId, Long paymentMethodId, BigDecimal amount) {
        RetryUtil.executeVoid("payment-service#createPayment(" + orderId + ")", () ->
                restClient.post()
                        .uri("/api/payments")
                        .body(new PaymentRequest(orderId, paymentMethodId, amount, "PENDING"))
                        .retrieve()
                        .toBodilessEntity()
        );
    }
}
