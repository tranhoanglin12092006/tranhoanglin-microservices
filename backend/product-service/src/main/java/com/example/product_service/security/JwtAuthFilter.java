package com.example.product_service.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@Component
@Order(1)
public class JwtAuthFilter extends OncePerRequestFilter {
    private final JwtUtil jwtUtil;

    public JwtAuthFilter(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String m = req.getMethod();
        String p = req.getRequestURI();

        // Cho phép đọc công khai, gửi liên hệ, đánh giá sản phẩm và đồng bộ kho nội bộ
        boolean isPublic = "OPTIONS".equalsIgnoreCase(m)
                || "GET".equalsIgnoreCase(m)
                || ("POST".equalsIgnoreCase(m) && p.equals("/api/contacts"))
                || ("POST".equalsIgnoreCase(m) && p.matches("^/api/products/\\d+/reviews$"))
                || ("PATCH".equalsIgnoreCase(m) && p.matches("^/api/products/\\d+/quantity$"))
                || ("PATCH".equalsIgnoreCase(m) && p.matches("^/api/products/\\d+/variants/stock$"));

        if (isPublic || !p.startsWith("/api/")) {
            chain.doFilter(req, res);
            return;
        }

        String auth = req.getHeader("Authorization");
        if (auth == null || !auth.startsWith("Bearer ")) {
            writeError(res, 401, "Thiếu JWT Bearer token. Vui lòng đăng nhập ADMIN.");
            return;
        }
        Map<String, String> claims = jwtUtil.validateAndParse(auth.substring(7).trim());
        if (claims == null) {
            writeError(res, 401, "JWT token không hợp lệ hoặc đã hết hạn.");
            return;
        }
        String role = claims.getOrDefault("role", "").toUpperCase();
        if (!"ADMIN".equals(role) && !"MANAGER".equals(role)) {
            writeError(res, 403, "Chỉ ADMIN hoặc MANAGER mới được phép thay đổi dữ liệu.");
            return;
        }
        chain.doFilter(req, res);
    }

    private void writeError(HttpServletResponse res, int status, String msg) throws IOException {
        res.setStatus(status);
        res.setContentType("application/json;charset=UTF-8");
        res.getOutputStream().write(("{\"message\":\"" + msg + "\"}").getBytes(StandardCharsets.UTF_8));
    }
}
