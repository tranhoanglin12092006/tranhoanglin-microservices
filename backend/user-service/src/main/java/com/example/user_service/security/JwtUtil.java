package com.example.user_service.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

/**
 * Tiện ích tạo & xác thực JWT chuẩn RFC 7519 (HS256) không phụ thuộc thư viện ngoài.
 */
@Component
public class JwtUtil {

    private static final Base64.Encoder B64_ENC = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder B64_DEC = Base64.getUrlDecoder();

    private final String secret;
    private final long expirationSeconds;

    public JwtUtil(
            @Value("${jwt.secret:}") String secret,
            @Value("${jwt.expiration-hours:24}") long expirationHours) {
        if (secret == null || secret.isBlank()) {
            this.secret = "velox-studio-dev-fallback-secret-key-2026-change-in-env";
        } else {
            this.secret = secret.trim();
        }
        this.expirationSeconds = Math.max(1, expirationHours) * 3600L;
    }

    public String generateToken(Long userId, String email, String role) {
        long now = Instant.now().getEpochSecond();
        long exp = now + expirationSeconds;

        String headerJson = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";
        String payloadJson = String.format(
                "{\"sub\":\"%s\",\"userId\":%d,\"email\":\"%s\",\"role\":\"%s\",\"iat\":%d,\"exp\":%d}",
                escapeJson(email),
                userId != null ? userId : 0L,
                escapeJson(email),
                escapeJson(role),
                now,
                exp
        );

        String headerB64 = B64_ENC.encodeToString(headerJson.getBytes(StandardCharsets.UTF_8));
        String payloadB64 = B64_ENC.encodeToString(payloadJson.getBytes(StandardCharsets.UTF_8));
        String signingInput = headerB64 + "." + payloadB64;
        String signature = signHmacSha256(signingInput);
        return signingInput + "." + signature;
    }

    public Map<String, String> validateAndParse(String token) {
        if (token == null || token.isBlank()) return null;
        String[] parts = token.split("\\.");
        if (parts.length != 3) return null;

        String signingInput = parts[0] + "." + parts[1];
        String expectedSig = signHmacSha256(signingInput);
        if (!MessageDigest.isEqual(
                expectedSig.getBytes(StandardCharsets.UTF_8),
                parts[2].getBytes(StandardCharsets.UTF_8))) {
            return null;
        }

        String payloadJson = new String(B64_DEC.decode(parts[1]), StandardCharsets.UTF_8);
        Map<String, String> claims = new HashMap<>();
        claims.put("email", extractString(payloadJson, "email"));
        claims.put("role", extractString(payloadJson, "role"));
        claims.put("userId", extractNumber(payloadJson, "userId"));
        claims.put("exp", extractNumber(payloadJson, "exp"));

        try {
            long exp = Long.parseLong(claims.getOrDefault("exp", "0"));
            if (Instant.now().getEpochSecond() >= exp) {
                return null; // Token hết hạn
            }
        } catch (NumberFormatException ex) {
            return null;
        }
        return claims;
    }

    private String signHmacSha256(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return B64_ENC.encodeToString(raw);
        } catch (Exception ex) {
            throw new IllegalStateException("Không thể ký JWT HS256", ex);
        }
    }

    private String escapeJson(String s) {
        return s == null ? "" : s.replace("\\", "\\\\").replace("\"", "\\\"");
    }

    private String extractString(String json, String field) {
        String key = "\"" + field + "\"";
        int idx = json.indexOf(key);
        if (idx < 0) return "";
        int colon = json.indexOf(':', idx + key.length());
        int q1 = json.indexOf('"', colon + 1);
        if (q1 < 0) return "";
        int q2 = json.indexOf('"', q1 + 1);
        return q2 > q1 ? json.substring(q1 + 1, q2) : "";
    }

    private String extractNumber(String json, String field) {
        String key = "\"" + field + "\"";
        int idx = json.indexOf(key);
        if (idx < 0) return "";
        int colon = json.indexOf(':', idx + key.length());
        int start = colon + 1;
        while (start < json.length() && Character.isWhitespace(json.charAt(start))) start++;
        int end = start;
        while (end < json.length() && Character.isDigit(json.charAt(end))) end++;
        return json.substring(start, end);
    }
}
