package com.example.user_service.controller;

import com.example.user_service.dto.AuthResponse;
import com.example.user_service.dto.LoginRequest;
import com.example.user_service.dto.RegisterRequest;
import com.example.user_service.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserService userService;
    private final String auditLogUrl;
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(3))
            .build();

    public AuthController(
            UserService userService,
            @Value("${audit.log.url:http://localhost:8089/api/audit-logs}") String auditLogUrl) {
        this.userService = userService;
        this.auditLogUrl = auditLogUrl;
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request, HttpServletRequest httpReq) {
        try {
            AuthResponse res = userService.login(request);
            logAuthEventAsync("USER_LOGIN", res.email(), res.role(), String.valueOf(res.id()),
                    "Đăng nhập thành công: " + res.email() + " (" + res.role() + ")", "SUCCESS", httpReq);
            return res;
        } catch (RuntimeException ex) {
            logAuthEventAsync("USER_LOGIN_FAILED", request.email(), null, null,
                    "Đăng nhập thất bại (" + request.email() + "): " + ex.getMessage(), "FAILED", httpReq);
            throw ex;
        }
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request, HttpServletRequest httpReq) {
        AuthResponse res = userService.register(request);
        logAuthEventAsync("USER_REGISTER", res.email(), res.role(), String.valueOf(res.id()),
                "Đăng ký tài khoản mới: " + res.email(), "SUCCESS", httpReq);
        return ResponseEntity.status(HttpStatus.CREATED).body(res);
    }

    @PostMapping("/google")
    public AuthResponse googleAuth(@RequestBody Map<String, String> body, HttpServletRequest httpReq) {
        String credential = body.getOrDefault("credential", "");
        AuthResponse res = userService.loginWithGoogle(credential);
        String action = res.message() != null && res.message().contains("Đăng ký")
                ? "USER_GOOGLE_REGISTER"
                : "USER_GOOGLE_LOGIN";
        logAuthEventAsync(action, res.email(), res.role(), String.valueOf(res.id()),
                "Google OAuth: " + res.email() + " (" + res.role() + ")", "SUCCESS", httpReq);
        return res;
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, String>> forgotPassword(@RequestBody Map<String, String> body) {
        userService.sendPasswordResetOtp(body.getOrDefault("email", ""));
        return ResponseEntity.ok(Map.of("message", "Đã gửi mã OTP 6 số tới email của bạn (hiệu lực 10 phút)."));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(@RequestBody Map<String, String> body) {
        userService.resetPasswordWithOtp(
                body.getOrDefault("email", ""),
                body.getOrDefault("otp", ""),
                body.getOrDefault("newPassword", "")
        );
        return ResponseEntity.ok(Map.of("message", "Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay."));
    }

    private void logAuthEventAsync(
            String action, String actor, String role, String targetId, String message, String status, HttpServletRequest request) {
        String ip = extractClientIp(request);
        String ua = request != null && request.getHeader("User-Agent") != null
                ? request.getHeader("User-Agent")
                : "UNKNOWN";
        if (ua.length() > 450) ua = ua.substring(0, 450);

        String json = "{"
                + "\"serviceName\":\"user-service\","
                + "\"action\":\"" + esc(action) + "\","
                + "\"actor\":\"" + esc(actor) + "\","
                + "\"actorRole\":" + (role == null ? "null" : "\"" + esc(role) + "\"") + ","
                + "\"targetType\":\"USER\","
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
        String[] headers = {"X-Forwarded-For", "X-Real-IP", "CF-Connecting-IP"};
        for (String h : headers) {
            String raw = request.getHeader(h);
            if (raw != null && !raw.isBlank() && !"unknown".equalsIgnoreCase(raw.trim())) {
                return normalizeIp(raw.split(",")[0].trim());
            }
        }
        return normalizeIp(request.getRemoteAddr());
    }

    private String normalizeIp(String ip) {
        if (ip == null || ip.isBlank()) return "unknown";
        String t = ip.trim();
        if ("0:0:0:0:0:0:0:1".equals(t) || "::1".equals(t)) return "127.0.0.1";
        return t;
    }

    private String esc(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", " ")
                .replace("\r", " ");
    }
}
