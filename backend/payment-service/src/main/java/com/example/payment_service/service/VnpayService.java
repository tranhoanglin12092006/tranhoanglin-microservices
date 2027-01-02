package com.example.payment_service.service;

import com.example.payment_service.config.VnpayConfig;
import com.example.payment_service.dto.VnpayCreateRequest;
import com.example.payment_service.entity.Payment;
import com.example.payment_service.entity.PaymentMethod;
import com.example.payment_service.messaging.PaymentEventProducer;
import com.example.payment_service.repository.PaymentMethodRepository;
import com.example.payment_service.repository.PaymentRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class VnpayService {

    private static final Logger log = LoggerFactory.getLogger(VnpayService.class);
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter VNP_DATE_FORMAT = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

    private final VnpayConfig config;
    private final PaymentRepository paymentRepository;
    private final PaymentMethodRepository paymentMethodRepository;
    private final PaymentEventProducer paymentEventProducer;
    private final HttpClient httpClient = HttpClient.newHttpClient();

    public VnpayService(
            VnpayConfig config,
            PaymentRepository paymentRepository,
            PaymentMethodRepository paymentMethodRepository,
            PaymentEventProducer paymentEventProducer) {
        this.config = config;
        this.paymentRepository = paymentRepository;
        this.paymentMethodRepository = paymentMethodRepository;
        this.paymentEventProducer = paymentEventProducer;
    }

    @Transactional
    public Map<String, Object> createPaymentUrl(VnpayCreateRequest request, HttpServletRequest httpRequest) {
        PaymentMethod vnpayMethod = paymentMethodRepository.findByCodeIgnoreCase("VNPAY")
                .orElseGet(() -> paymentMethodRepository.save(
                        new PaymentMethod(null, "VNPAY", "Cổng thanh toán VNPay", true)
                ));

        BigDecimal roundedAmount = request.amount().setScale(0, RoundingMode.HALF_UP);
        long vnpAmount = roundedAmount.multiply(BigDecimal.valueOf(100)).longValueExact();

        String txnRef = request.orderId() + "T" + System.currentTimeMillis();
        String orderInfo = (request.orderInfo() != null && !request.orderInfo().isBlank())
                ? request.orderInfo().trim()
                : "Thanh toan don hang " + request.orderId();

        // Lưu giao dịch PENDING vào MySQL payments_db
        Payment payment = new Payment();
        payment.setOrderId(request.orderId());
        payment.setPaymentMethod(vnpayMethod);
        payment.setAmount(roundedAmount);
        payment.setStatus("PENDING");
        payment.setTransactionCode(txnRef);
        payment.setCreatedAt(LocalDateTime.now());
        payment = paymentRepository.save(payment);

        LocalDateTime now = LocalDateTime.now();
        String createDate = now.format(VNP_DATE_FORMAT);
        String expireDate = now.plusMinutes(30).format(VNP_DATE_FORMAT);

        Map<String, String> vnpParams = new TreeMap<>();
        vnpParams.put("vnp_Version", config.getVersion());
        vnpParams.put("vnp_Command", config.getCommand());
        vnpParams.put("vnp_TmnCode", config.getTmnCode());
        vnpParams.put("vnp_Amount", String.valueOf(vnpAmount));
        vnpParams.put("vnp_CurrCode", "VND");
        if (request.bankCode() != null && !request.bankCode().isBlank()) {
            vnpParams.put("vnp_BankCode", request.bankCode().trim());
        }
        vnpParams.put("vnp_TxnRef", txnRef);
        vnpParams.put("vnp_OrderInfo", orderInfo);
        vnpParams.put("vnp_OrderType", config.getOrderType());
        vnpParams.put("vnp_Locale", "vn");
        vnpParams.put("vnp_ReturnUrl", config.getReturnUrl());
        vnpParams.put("vnp_IpAddr", VnpayConfig.getIpAddress(httpRequest));
        vnpParams.put("vnp_CreateDate", createDate);
        vnpParams.put("vnp_ExpireDate", expireDate);

        StringBuilder hashData = new StringBuilder();
        StringBuilder query = new StringBuilder();

        for (Iterator<Map.Entry<String, String>> it = vnpParams.entrySet().iterator(); it.hasNext(); ) {
            Map.Entry<String, String> entry = it.next();
            String fieldName = entry.getKey();
            String fieldValue = entry.getValue();
            if (fieldValue == null || fieldValue.isEmpty()) {
                continue;
            }
            String encodedName = URLEncoder.encode(fieldName, StandardCharsets.US_ASCII);
            String encodedValue = URLEncoder.encode(fieldValue, StandardCharsets.US_ASCII);
            if (!hashData.isEmpty()) {
                hashData.append('&');
                query.append('&');
            }
            hashData.append(fieldName).append('=').append(encodedValue);
            query.append(encodedName).append('=').append(encodedValue);
        }

        String secureHash = VnpayConfig.hmacSHA512(config.getHashSecret(), hashData.toString());
        query.append("&vnp_SecureHash=").append(secureHash);

        String paymentUrl = config.getPayUrl() + "?" + query;

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("paymentId", payment.getId());
        result.put("orderId", request.orderId());
        result.put("txnRef", txnRef);
        result.put("amount", roundedAmount);
        result.put("paymentUrl", paymentUrl);
        return result;
    }

    @Transactional
    public Map<String, Object> verifyAndProcessReturn(Map<String, String> params) {
        String receivedHash = params.getOrDefault("vnp_SecureHash", "");
        boolean validSignature = verifySignature(params, receivedHash);

        String txnRef = params.getOrDefault("vnp_TxnRef", "");
        String responseCode = params.getOrDefault("vnp_ResponseCode", "99");
        String transactionStatus = params.getOrDefault("vnp_TransactionStatus", "99");
        String transactionNo = params.getOrDefault("vnp_TransactionNo", "");
        String bankCode = params.getOrDefault("vnp_BankCode", "");
        String payDate = params.getOrDefault("vnp_PayDate", "");
        String amountStr = params.getOrDefault("vnp_Amount", "0");

        BigDecimal amount = BigDecimal.ZERO;
        try {
            amount = new BigDecimal(amountStr).divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);
        } catch (NumberFormatException ignored) {
        }

        Long orderId = extractOrderIdFromTxnRef(txnRef);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("validSignature", validSignature);
        result.put("code", responseCode);
        result.put("txnRef", txnRef);
        result.put("transactionNo", transactionNo);
        result.put("bankCode", bankCode);
        result.put("payDate", payDate);
        result.put("amount", amount);
        result.put("orderId", orderId);

        if (!validSignature) {
            result.put("success", false);
            result.put("status", "INVALID_SIGNATURE");
            result.put("message", "Chữ ký bảo mật VNPay không hợp lệ.");
            return result;
        }

        Optional<Payment> paymentOpt = paymentRepository.findByTransactionCode(txnRef);
        if (paymentOpt.isPresent()) {
            Payment payment = paymentOpt.get();
            result.put("orderId", payment.getOrderId());
            orderId = payment.getOrderId();

            if ("00".equals(responseCode) && "00".equals(transactionStatus)) {
                if (!"PAID".equals(payment.getStatus())) {
                    payment.setStatus("PAID");
                    payment.setPaidAt(LocalDateTime.now());
                    paymentRepository.save(payment);
                    boolean published = paymentEventProducer.publish(
                            orderId,
                            "VNPAY",
                            "PAID",
                            txnRef,
                            payment.getAmount(),
                            "Thanh toán VNPay thành công"
                    );
                    if (!published) {
                        confirmOrderInOrderService(orderId);
                    }
                }
                result.put("success", true);
                result.put("status", "PAID");
                result.put("message", "Thanh toán VNPay thành công! Đơn hàng đã được xác nhận.");
                return result;
            } else {
                if (!"PAID".equals(payment.getStatus())) {
                    payment.setStatus("FAILED");
                    paymentRepository.save(payment);
                    paymentEventProducer.publish(
                            orderId,
                            "VNPAY",
                            "FAILED",
                            txnRef,
                            payment.getAmount(),
                            VnpayConfig.getMessageForCode(responseCode)
                    );
                }
                result.put("success", false);
                result.put("status", "FAILED");
                result.put("message", VnpayConfig.getMessageForCode(responseCode));
                return result;
            }
        }

        // Trường hợp không tìm thấy bản ghi payment nhưng chữ ký hợp lệ
        boolean isOk = "00".equals(responseCode) && "00".equals(transactionStatus);
        result.put("success", isOk);
        result.put("status", isOk ? "PAID" : "FAILED");
        result.put("message", isOk
                ? "Thanh toán VNPay thành công!"
                : VnpayConfig.getMessageForCode(responseCode));
        return result;
    }

    @Transactional
    public Map<String, String> processIpn(Map<String, String> params) {
        String receivedHash = params.getOrDefault("vnp_SecureHash", "");
        if (!verifySignature(params, receivedHash)) {
            return Map.of("RspCode", "97", "Message", "Invalid Checksum");
        }

        String txnRef = params.getOrDefault("vnp_TxnRef", "");
        Optional<Payment> paymentOpt = paymentRepository.findByTransactionCode(txnRef);
        if (paymentOpt.isEmpty()) {
            return Map.of("RspCode", "01", "Message", "Order not found");
        }

        Payment payment = paymentOpt.get();
        String amountStr = params.getOrDefault("vnp_Amount", "0");
        try {
            long incomingVnpAmount = Long.parseLong(amountStr);
            long expectedVnpAmount = payment.getAmount().multiply(BigDecimal.valueOf(100)).longValueExact();
            if (incomingVnpAmount != expectedVnpAmount) {
                return Map.of("RspCode", "04", "Message", "Invalid Amount");
            }
        } catch (Exception ex) {
            return Map.of("RspCode", "04", "Message", "Invalid Amount");
        }

        if ("PAID".equals(payment.getStatus())) {
            return Map.of("RspCode", "02", "Message", "Order already confirmed");
        }

        String responseCode = params.getOrDefault("vnp_ResponseCode", "99");
        String transactionStatus = params.getOrDefault("vnp_TransactionStatus", "99");
        if ("00".equals(responseCode) && "00".equals(transactionStatus)) {
            payment.setStatus("PAID");
            payment.setPaidAt(LocalDateTime.now());
            paymentRepository.save(payment);
            boolean published = paymentEventProducer.publish(
                    payment.getOrderId(),
                    "VNPAY",
                    "PAID",
                    txnRef,
                    payment.getAmount(),
                    "VNPay IPN xác nhận thanh toán thành công"
            );
            if (!published) {
                confirmOrderInOrderService(payment.getOrderId());
            }
        } else {
            payment.setStatus("FAILED");
            paymentRepository.save(payment);
            paymentEventProducer.publish(
                    payment.getOrderId(),
                    "VNPAY",
                    "FAILED",
                    txnRef,
                    payment.getAmount(),
                    VnpayConfig.getMessageForCode(responseCode)
            );
        }
        return Map.of("RspCode", "00", "Message", "Confirm Success");
    }

    private boolean verifySignature(Map<String, String> params, String receivedHash) {
        if (receivedHash == null || receivedHash.isBlank()) {
            return false;
        }
        Map<String, String> sorted = new TreeMap<>(params);
        sorted.remove("vnp_SecureHash");
        sorted.remove("vnp_SecureHashType");

        StringBuilder hashData = new StringBuilder();
        for (Map.Entry<String, String> entry : sorted.entrySet()) {
            String key = entry.getKey();
            String value = entry.getValue();
            if (value == null || value.isEmpty() || !key.startsWith("vnp_")) {
                continue;
            }
            String encodedValue = URLEncoder.encode(value, StandardCharsets.US_ASCII);
            if (!hashData.isEmpty()) {
                hashData.append('&');
            }
            hashData.append(key).append('=').append(encodedValue);
        }

        String computedHash = VnpayConfig.hmacSHA512(config.getHashSecret(), hashData.toString());
        return MessageDigest.isEqual(
                computedHash.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8),
                receivedHash.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8)
        );
    }

    private Long extractOrderIdFromTxnRef(String txnRef) {
        if (txnRef == null || txnRef.isBlank()) return null;
        int idx = txnRef.indexOf('T');
        String raw = idx > 0 ? txnRef.substring(0, idx) : txnRef;
        try {
            return Long.parseLong(raw);
        } catch (NumberFormatException ignored) {
            return null;
        }
    }

    private void confirmOrderInOrderService(Long orderId) {
        if (orderId == null) return;
        try {
            String baseUrl = config.getOrderServiceUrl().replaceAll("/+$", "");
            HttpRequest getReq = HttpRequest.newBuilder()
                    .uri(URI.create(baseUrl + "/api/orders/" + orderId))
                    .GET()
                    .build();
            HttpResponse<String> getRes = httpClient.send(getReq, HttpResponse.BodyHandlers.ofString());
            if (getRes.statusCode() != 200) {
                log.warn("Không lấy được đơn #{} từ order-service (HTTP {})", orderId, getRes.statusCode());
                return;
            }

            String body = getRes.body();
            String status = extractJsonString(body, "status");
            if (!"PENDING".equalsIgnoreCase(status)) {
                return;
            }
            String customerName = extractJsonString(body, "customerName");
            String shippingAddress = extractJsonString(body, "shippingAddress");
            String phone = extractJsonString(body, "phone");

            String json = String.format(
                    "{\"customerName\":\"%s\",\"shippingAddress\":\"%s\",\"phone\":\"%s\",\"status\":\"CONFIRMED\"}",
                    escapeJson(customerName),
                    escapeJson(shippingAddress),
                    escapeJson(phone)
            );

            HttpRequest putReq = HttpRequest.newBuilder()
                    .uri(URI.create(baseUrl + "/api/orders/" + orderId))
                    .header("Content-Type", "application/json")
                    .PUT(HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8))
                    .build();
            HttpResponse<String> putRes = httpClient.send(putReq, HttpResponse.BodyHandlers.ofString());
            log.info("Đã cập nhật đơn #{} sang CONFIRMED sau thanh toán VNPay (HTTP {})", orderId, putRes.statusCode());
        } catch (Exception ex) {
            log.warn("Không thể tự động xác nhận đơn #{} ở order-service: {}", orderId, ex.getMessage());
        }
    }

    private String extractJsonString(String json, String field) {
        String key = "\"" + field + "\"";
        int idx = json.indexOf(key);
        if (idx < 0) return "";
        int colon = json.indexOf(':', idx + key.length());
        if (colon < 0) return "";
        int firstQuote = json.indexOf('"', colon + 1);
        if (firstQuote < 0) return "";
        int endQuote = firstQuote + 1;
        while (endQuote < json.length()) {
            char c = json.charAt(endQuote);
            if (c == '"' && json.charAt(endQuote - 1) != '\\') break;
            endQuote++;
        }
        return json.substring(firstQuote + 1, endQuote);
    }

    private String escapeJson(String value) {
        if (value == null) return "";
        return value.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}
