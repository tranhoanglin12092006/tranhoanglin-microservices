package com.example.order_service.client;

import com.example.order_service.dto.VoucherApplyRequest;
import com.example.order_service.dto.VoucherApplyResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;

@Component
public class PromotionClient {

    private final RestClient restClient;

    public PromotionClient(
            @LoadBalanced RestClient.Builder builder,
            @Value("${services.promotion.url}") String url
    ) {
        this.restClient = builder.baseUrl(url).build();
    }

    public VoucherApplyResponse applyVoucher(String code, BigDecimal orderAmount) {
        return RetryUtil.execute("promotion-service#applyVoucher(" + code + ")", () ->
                restClient.post()
                        .uri("/api/promotions/apply")
                        .body(new VoucherApplyRequest(code, orderAmount))
                        .retrieve()
                        .body(VoucherApplyResponse.class)
        );
    }

    public void releaseVoucher(String code) {
        RetryUtil.executeVoid("promotion-service#releaseVoucher(" + code + ")", () ->
                restClient.post()
                        .uri("/api/promotions/release/{code}", code)
                        .retrieve()
                        .toBodilessEntity()
        );
    }
}
