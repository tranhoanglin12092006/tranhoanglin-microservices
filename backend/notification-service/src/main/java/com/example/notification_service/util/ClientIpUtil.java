package com.example.notification_service.util;

import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Tiện ích lấy địa chỉ IP thật của client (hỗ trợ proxy/Cloudflare/Nginx)
 * và cache IP Public hiện tại của máy chủ để hiển thị rõ khi chạy localhost.
 */
@Component
public class ClientIpUtil {

    private static final Logger log = LoggerFactory.getLogger(ClientIpUtil.class);
    private static final long CACHE_TTL_MS = 30 * 60 * 1000L; // 30 phút

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(4))
            .build();
    private final AtomicReference<CachedIp> cachedPublicIp = new AtomicReference<>(new CachedIp("", 0));

    private record CachedIp(String ip, long fetchedAt) {}

    public String extractClientIp(HttpServletRequest request) {
        if (request == null) {
            return resolvePublicIp();
        }
        String[] headers = {
                "X-Forwarded-For",
                "X-Real-IP",
                "CF-Connecting-IP",
                "Proxy-Client-IP",
                "WL-Proxy-Client-IP"
        };
        for (String h : headers) {
            String raw = request.getHeader(h);
            if (raw != null && !raw.isBlank() && !"unknown".equalsIgnoreCase(raw.trim())) {
                String first = raw.split(",")[0].trim();
                return normalize(first);
            }
        }
        return normalize(request.getRemoteAddr());
    }

    public String extractUserAgent(HttpServletRequest request) {
        if (request == null) return "SYSTEM";
        String ua = request.getHeader("User-Agent");
        if (ua == null || ua.isBlank()) return "UNKNOWN";
        return ua.length() > 480 ? ua.substring(0, 480) : ua;
    }

    public String normalize(String ip) {
        if (ip == null || ip.isBlank()) return "unknown";
        String trimmed = ip.trim();
        if ("0:0:0:0:0:0:0:1".equals(trimmed) || "::1".equals(trimmed)) {
            return "127.0.0.1";
        }
        return trimmed;
    }

    public boolean isLocalIp(String ip) {
        if (ip == null || ip.isBlank()) return true;
        String v = ip.trim();
        return "127.0.0.1".equals(v)
                || "localhost".equalsIgnoreCase(v)
                || "::1".equals(v)
                || v.startsWith("10.")
                || v.startsWith("192.168.");
    }

    public String resolvePublicIp() {
        long now = System.currentTimeMillis();
        CachedIp cur = cachedPublicIp.get();
        if (!cur.ip().isBlank() && (now - cur.fetchedAt()) < CACHE_TTL_MS) {
            return cur.ip();
        }
        String[] providers = {
                "https://api.ipify.org",
                "https://checkip.amazonaws.com"
        };
        for (String url : providers) {
            try {
                HttpRequest req = HttpRequest.newBuilder()
                        .uri(URI.create(url))
                        .timeout(Duration.ofSeconds(4))
                        .GET()
                        .build();
                HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
                if (res.statusCode() == 200) {
                    String ip = res.body() == null ? "" : res.body().trim();
                    if (!ip.isBlank() && ip.length() <= 60 && !ip.contains("<")) {
                        cachedPublicIp.set(new CachedIp(ip, now));
                        return ip;
                    }
                }
            } catch (Exception ex) {
                log.debug("Không lấy được IP public từ {}: {}", url, ex.getMessage());
            }
        }
        return cur.ip().isBlank() ? "unavailable" : cur.ip();
    }
}
