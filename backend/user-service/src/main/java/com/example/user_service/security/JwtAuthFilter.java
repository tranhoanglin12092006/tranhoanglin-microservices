package com.example.user_service.security;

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

/**
 * Filter kiểm tra JWT Bearer Token cho các endpoint quản trị nhạy cảm của user-service.
 * - /api/auth/**, OPTIONS, GET /api/users/{id} (phục vụ notification-service & hồ sơ cá nhân) được cho qua.
 * - GET /api/users, GET /api/users/search yêu cầu JWT hợp lệ + role ADMIN hoặc MANAGER.
 * - PATCH /api/users/{id}/role và DELETE /api/users/** yêu cầu JWT hợp lệ + role ADMIN.
 */
@Component
@Order(1)
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;

    public JwtAuthFilter(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        String method = request.getMethod();
        String path = request.getRequestURI();

        if ("OPTIONS".equalsIgnoreCase(method) || path.startsWith("/api/auth/")) {
            filterChain.doFilter(request, response);
            return;
        }

        boolean requireAdmin =
                ("DELETE".equalsIgnoreCase(method) && path.startsWith("/api/users/"))
                        || ("PATCH".equalsIgnoreCase(method) && path.matches("^/api/users/\\d+/role$"));

        boolean requireAdminOrManager =
                "GET".equalsIgnoreCase(method)
                        && (path.equals("/api/users") || path.equals("/api/users/search"));

        if (!requireAdmin && !requireAdminOrManager) {
            filterChain.doFilter(request, response);
            return;
        }

        String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            writeJsonError(response, HttpServletResponse.SC_UNAUTHORIZED,
                    "Thiếu JWT Bearer token. Vui lòng đăng nhập lại.");
            return;
        }

        String token = authHeader.substring(7).trim();
        Map<String, String> claims = jwtUtil.validateAndParse(token);
        if (claims == null) {
            writeJsonError(response, HttpServletResponse.SC_UNAUTHORIZED,
                    "JWT token không hợp lệ hoặc đã hết hạn.");
            return;
        }

        String role = claims.getOrDefault("role", "").toUpperCase();
        if (requireAdmin && !"ADMIN".equals(role)) {
            writeJsonError(response, HttpServletResponse.SC_FORBIDDEN,
                    "Bạn không có quyền ADMIN để thực hiện thao tác này.");
            return;
        }
        if (requireAdminOrManager && !"ADMIN".equals(role) && !"MANAGER".equals(role)) {
            writeJsonError(response, HttpServletResponse.SC_FORBIDDEN,
                    "Chỉ ADMIN hoặc MANAGER mới được phép truy cập danh sách người dùng.");
            return;
        }

        filterChain.doFilter(request, response);
    }

    private void writeJsonError(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json;charset=UTF-8");
        byte[] bytes = ("{\"message\":\"" + message + "\"}").getBytes(StandardCharsets.UTF_8);
        response.getOutputStream().write(bytes);
    }
}
