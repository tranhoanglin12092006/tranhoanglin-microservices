package com.example.payment_service.service;

import com.example.payment_service.config.SepayConfig;
import com.example.payment_service.dto.SepayCreateRequest;
import com.example.payment_service.entity.Payment;
import com.example.payment_service.entity.PaymentMethod;
import com.example.payment_service.messaging.PaymentEventProducer;
import com.example.payment_service.repository.PaymentMethodRepository;
import com.example.payment_service.repository.PaymentRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class SepayService {

    private static final Logger log = LoggerFactory.getLogger(SepayService.class);

    // Danh sách trường tham gia ký theo chuẩn SePay Payment Gateway SDK
    private static final List<String> SIGNED_FIELDS = List.of(
            "merchant",
            "operation",
            "payment_method",
            "order_amount",
            "currency",
            "order_invoice_number",
            "order_description",
            "customer_id",
            "success_url",
            "error_url",
            "cancel_url"
    );

    private final SepayConfig config;
    private final PaymentRepository paymentRepository;
    private final PaymentMethodRepository paymentMethodRepository;
    private final PaymentEventProducer paymentEventProducer;
    private final HttpClient httpClient = HttpClient.newHttpClient();

    public SepayService(
            SepayConfig config,
            PaymentRepository paymentRepository,
            PaymentMethodRepository paymentMethodRepository,
            PaymentEventProducer paymentEventProducer) {
        this.config = config;
        this.paymentRepository = paymentRepository;
        this.paymentMethodRepository = paymentMethodRepository;
        this.paymentEventProducer = paymentEventProducer;
    }

    @Transactional
    public Map<String, Object> createCheckout(SepayCreateRequest request) {
        if (config.getMerchantId() == null || config.getMerchantId().isBlank()
                || config.getSecretKey() == null || config.getSecretKey().isBlank()) {
            throw new IllegalStateException("Chưa cấu hình SEPAY_MERCHANT_ID / SEPAY_SECRET_KEY trong file .env của payment-service.");
        }

        PaymentMethod sepayMethod = paymentMethodRepository.findByCodeIgnoreCase("SEPAY")
                .orElseGet(() -> paymentMethodRepository.save(
                        new PaymentMethod(null, "SEPAY", "Cổng thanh toán SePay (QR / Ngân hàng)", true)
                ));

        BigDecimal roundedAmount = request.amount().setScale(0, RoundingMode.HALF_UP);
        String invoiceNumber = "DH" + request.orderId() + "T" + (System.currentTimeMillis() % 100000000L);
        String description = (request.orderDescription() != null && !request.orderDescription().isBlank())
                ? request.orderDescription().trim()
                : "Thanh toan don hang #" + request.orderId();

        Payment payment = new Payment();
        payment.setOrderId(request.orderId());
        payment.setPaymentMethod(sepayMethod);
        payment.setAmount(roundedAmount);
        payment.setStatus("PENDING");
        payment.setTransactionCode(invoiceNumber);
        payment.setCreatedAt(LocalDateTime.now());
        payment = paymentRepository.save(payment);

        String baseReturn = config.getReturnUrl();
        String sep = baseReturn.contains("?") ? "&" : "?";
        String successUrl = baseReturn + sep + "status=success&orderId=" + request.orderId() + "&invoice=" + invoiceNumber;
        String errorUrl = baseReturn + sep + "status=error&orderId=" + request.orderId() + "&invoice=" + invoiceNumber;
        String cancelUrl = baseReturn + sep + "status=cancel&orderId=" + request.orderId() + "&invoice=" + invoiceNumber;

        String paymentMethod = (request.paymentMethod() != null && !request.paymentMethod().isBlank())
                ? request.paymentMethod().trim().toUpperCase()
                : "BANK_TRANSFER";

        Map<String, String> fields = new LinkedHashMap<>();
        fields.put("merchant", config.getMerchantId().trim());
        fields.put("operation", "PURCHASE");
        fields.put("payment_method", paymentMethod);
        fields.put("order_amount", roundedAmount.toPlainString());
        fields.put("currency", "VND");
        fields.put("order_invoice_number", invoiceNumber);
        fields.put("order_description", description);
        fields.put("success_url", successUrl);
        fields.put("error_url", errorUrl);
        fields.put("cancel_url", cancelUrl);

        String signature = signFields(fields, config.getSecretKey().trim());
        fields.put("signature", signature);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("checkoutUrl", config.getCheckoutUrl().trim());
        result.put("fields", fields);
        result.put("paymentId", payment.getId());
        result.put("orderId", request.orderId());
        result.put("invoiceNumber", invoiceNumber);
        result.put("amount", roundedAmount);
        return result;
    }

    @Transactional
    public Map<String, Object> confirmReturn(String invoice, String status, Long orderId) {
        String normalized = status == null ? "" : status.trim().toLowerCase();
        boolean isSuccess = "success".equals(normalized) || "paid".equals(normalized);
        boolean isCancelled = "cancel".equals(normalized) || "cancelled".equals(normalized);

        Payment payment = null;
        if (invoice != null && !invoice.isBlank()) {
            payment = paymentRepository.findByTransactionCode(invoice.trim()).orElse(null);
        }

        if (payment != null) {
            if (isSuccess && !"PAID".equalsIgnoreCase(payment.getStatus())) {
                payment.setStatus("PAID");
                payment.setPaidAt(LocalDateTime.now());
                paymentRepository.save(payment);
                boolean published = paymentEventProducer.publish(
                        payment.getOrderId(),
                        "SEPAY",
                        "PAID",
                        payment.getTransactionCode(),
                        payment.getAmount(),
                        "Thanh toán qua SePay thành công"
                );
                if (!published) {
                    confirmOrderStatusAsync(payment.getOrderId());
                }
            } else if (!isSuccess && "PENDING".equalsIgnoreCase(payment.getStatus())) {
                String nextStatus = isCancelled ? "CANCELLED" : "FAILED";
                payment.setStatus(nextStatus);
                paymentRepository.save(payment);
                paymentEventProducer.publish(
                        payment.getOrderId(),
                        "SEPAY",
                        nextStatus,
                        payment.getTransactionCode(),
                        payment.getAmount(),
                        isCancelled ? "Khách hủy giao dịch SePay" : "Thanh toán SePay thất bại"
                );
            }
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("success", isSuccess);
        res.put("status", isSuccess ? "PAID" : (isCancelled ? "CANCELLED" : "FAILED"));
        res.put("orderId", payment != null ? payment.getOrderId() : orderId);
        res.put("invoice", invoice);
        res.put("amount", payment != null ? payment.getAmount() : BigDecimal.ZERO);
        res.put("message", isSuccess
                ? "Thanh toán qua SePay thành công! Đơn hàng của bạn đã được xác nhận."
                : isCancelled
                        ? "Bạn đã hủy giao dịch thanh toán SePay."
                        : "Thanh toán qua SePay chưa hoàn tất. Vui lòng thử lại hoặc chọn phương thức khác.");
        return res;
    }

    @Transactional
    public Map<String, Object> handleIpn(Map<String, Object> payload) {
        log.info("Nhận IPN/Webhook từ SePay: {}", payload);
        String notificationType = String.valueOf(payload.getOrDefault("notification_type", ""));
        String invoice = null;

        Object orderObj = payload.get("order");
        if (orderObj instanceof Map<?, ?> orderMap) {
            Object inv = orderMap.get("order_invoice_number");
            if (inv != null) invoice = String.valueOf(inv);
        }
        if (invoice == null && payload.get("order_invoice_number") != null) {
            invoice = String.valueOf(payload.get("order_invoice_number"));
        }

        if (invoice != null && !invoice.isBlank()) {
            final String targetInvoice = invoice.trim();
            paymentRepository.findByTransactionCode(targetInvoice).ifPresent(payment -> {
                if ("ORDER_PAID".equalsIgnoreCase(notificationType) || "PAID".equalsIgnoreCase(String.valueOf(payload.get("status")))) {
                    if (!"PAID".equalsIgnoreCase(payment.getStatus())) {
                        payment.setStatus("PAID");
                        payment.setPaidAt(LocalDateTime.now());
                        paymentRepository.save(payment);
                        boolean published = paymentEventProducer.publish(
                                payment.getOrderId(),
                                "SEPAY",
                                "PAID",
                                payment.getTransactionCode(),
                                payment.getAmount(),
                                "SePay IPN xác nhận thanh toán thành công"
                        );
                        if (!published) {
                            confirmOrderStatusAsync(payment.getOrderId());
                        }
                    }
                }
            });
        }

        return Map.of("success", true, "message", "IPN received");
    }

    private String signFields(Map<String, String> fields, String secretKey) {
        List<String> parts = new ArrayList<>();
        for (String key : SIGNED_FIELDS) {
            String value = fields.get(key);
            if (value == null || value.isBlank()) continue;
            parts.add(key + "=" + value);
        }
        String signedString = String.join(",", parts);
        return SepayConfig.hmacSha256Base64(secretKey, signedString);
    }

    private void confirmOrderStatusAsync(Long orderId) {
        if (orderId == null) return;
        Thread t = new Thread(() -> {
            try {
                String body = "{\"status\":\"CONFIRMED\"}";
                HttpRequest req = HttpRequest.newBuilder()
                        .uri(URI.create(config.getOrderServiceUrl() + "/api/orders/" + orderId))
                        .header("Content-Type", "application/json")
                        .timeout(Duration.ofSeconds(5))
                        .PUT(HttpRequest.BodyPublishers.ofString(body))
                        .build();
                httpClient.send(req, HttpResponse.BodyHandlers.discarding());
            } catch (Exception ex) {
                log.warn("Không thể tự động chuyển đơn #{} sang CONFIRMED: {}", orderId, ex.getMessage());
            }
        });
        t.setDaemon(true);
        t.start();
    }
}
