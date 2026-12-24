package com.example.notification_service.security;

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

@Component
public class JwtUtil {
    private static final Base64.Decoder B64_DEC = Base64.getUrlDecoder();
    private static final Base64.Encoder B64_ENC = Base64.getUrlEncoder().withoutPadding();
    private final String secret;

    public JwtUtil(@Value("${jwt.secret:}") String secret) {
        this.secret = (secret == null || secret.isBlank())
                ? "velox-studio-super-secret-jwt-key-2026-microservices-hs256"
                : secret.trim();
    }

    public Map<String, String> validateAndParse(String token) {
        if (token == null || token.isBlank()) return null;
        String[] parts = token.split("\\.");
        if (parts.length != 3) return null;
        String expected = sign(parts[0] + "." + parts[1]);
        if (!MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8), parts[2].getBytes(StandardCharsets.UTF_8))) {
            return null;
        }
        String payload = new String(B64_DEC.decode(parts[1]), StandardCharsets.UTF_8);
        Map<String, String> claims = new HashMap<>();
        claims.put("role", extractString(payload, "role"));
        claims.put("exp", extractNumber(payload, "exp"));
        try {
            if (Instant.now().getEpochSecond() >= Long.parseLong(claims.getOrDefault("exp", "0"))) return null;
        } catch (NumberFormatException ex) {
            return null;
        }
        return claims;
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return B64_ENC.encodeToString(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new IllegalStateException("JWT verify error", ex);
        }
    }

    private String extractString(String json, String field) {
        String key = "\"" + field + "\"";
        int idx = json.indexOf(key);
        if (idx < 0) return "";
        int q1 = json.indexOf('"', json.indexOf(':', idx + key.length()) + 1);
        int q2 = q1 >= 0 ? json.indexOf('"', q1 + 1) : -1;
        return q2 > q1 ? json.substring(q1 + 1, q2) : "";
    }

    private String extractNumber(String json, String field) {
        String key = "\"" + field + "\"";
        int idx = json.indexOf(key);
        if (idx < 0) return "";
        int start = json.indexOf(':', idx + key.length()) + 1;
        while (start < json.length() && Character.isWhitespace(json.charAt(start))) start++;
        int end = start;
        while (end < json.length() && Character.isDigit(json.charAt(end))) end++;
        return json.substring(start, end);
    }
}
