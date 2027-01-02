package com.example.payment_service.service;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.concurrent.CompletableFuture;

/**
 * Gửi log thanh toán (VNPay / SePay) bất đồng bộ sang notification-service (:8089) để lưu vào DB riêng audit_logs_db.
 */
@Component
public class PaymentAuditLogger {

    private final String auditLogUrl;
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(3))
            .build();

    public PaymentAuditLogger(@Value("${audit.log.url:http://localhost:8089/api/audit-logs}") String auditLogUrl) {
        this.auditLogUrl = auditLogUrl;
    }

    public void logAsync(String action, String targetId, String message, String status, HttpServletRequest request) {
        String ip = extractClientIp(request);
        String ua = request != null && request.getHeader("User-Agent") != null
                ? request.getHeader("User-Agent")
                : "UNKNOWN";
        if (ua.length() > 450) ua = ua.substring(0, 450);

        String json = "{"
                + "\"serviceName\":\"payment-service\","
                + "\"action\":\"" + esc(action) + "\","
                + "\"actor\":\"PAYMENT_GATEWAY\","
                + "\"actorRole\":\"SYSTEM\","
                + "\"targetType\":\"ORDER\","
                + "\"targetId\":" + (targetId == null ? "null" : "\"" + esc(targetId) + "\"") + ","
                + "\"message\":\"" + esc(message) + "\","
                + "\"ipAddress\":\"" + esc(ip) + "\","
                + "\"userAgent\":\"" + esc(ua) + "\","
                + "\"status\":\"" + esc(status) + "\""
                + "}";

        CompletableFuture.runAsync(() -> {
            long delay = 300L;
            for (int attempt = 1; attempt <= 3; attempt++) {
                try {
                    HttpRequest req = HttpRequest.newBuilder()
                            .uri(URI.create(auditLogUrl))
                            .header("Content-Type", "application/json")
                            .timeout(Duration.ofSeconds(4))
                            .POST(HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8))
                            .build();
                    HttpResponse<Void> res = httpClient.send(req, HttpResponse.BodyHandlers.discarding());
                    if (res.statusCode() < 500) return;
                } catch (Exception ignored) {
                    // Thử lại ở vòng tiếp theo
                }
                if (attempt < 3) {
                    try { Thread.sleep(delay); } catch (InterruptedException ie) { Thread.currentThread().interrupt(); return; }
                    delay *= 2;
                }
            }
        });
    }

    private String extractClientIp(HttpServletRequest request) {
        if (request == null) return "unknown";
        for (String h : new String[]{"X-Forwarded-For", "X-Real-IP", "CF-Connecting-IP"}) {
            String raw = request.getHeader(h);
            if (raw != null && !raw.isBlank() && !"unknown".equalsIgnoreCase(raw.trim())) {
                return normalize(raw.split(",")[0].trim());
            }
        }
        return normalize(request.getRemoteAddr());
    }

    private String normalize(String ip) {
        if (ip == null || ip.isBlank()) return "unknown";
        String t = ip.trim();
        return ("0:0:0:0:0:0:0:1".equals(t) || "::1".equals(t)) ? "127.0.0.1" : t;
    }

    private String esc(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", " ").replace("\r", " ");
    }
}
