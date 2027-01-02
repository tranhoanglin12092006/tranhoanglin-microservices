package com.example.notification_service.service;

import com.example.notification_service.util.ClientIpUtil;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Lưu toàn bộ nhật ký hoạt động (Audit Logs) vào database MySQL riêng biệt: audit_logs_db.
 * Không dùng chung EntityManagerFactory với notifications_db để đảm bảo cô lập dữ liệu hoàn toàn.
 */
@Service
public class AuditLogService {

    private static final Logger log = LoggerFactory.getLogger(AuditLogService.class);

    private final ClientIpUtil clientIpUtil;
    private final String dbUrl;
    private final String dbUser;
    private final String dbPassword;
    private JdbcTemplate jdbc;

    public AuditLogService(
            ClientIpUtil clientIpUtil,
            @Value("${audit.db.url:jdbc:mysql://localhost:3306/audit_logs_db?createDatabaseIfNotExist=true&useUnicode=true&characterEncoding=UTF-8}") String dbUrl,
            @Value("${audit.db.username:root}") String dbUser,
            @Value("${audit.db.password:}") String dbPassword) {
        this.clientIpUtil = clientIpUtil;
        this.dbUrl = dbUrl;
        this.dbUser = dbUser;
        this.dbPassword = dbPassword;
    }

    @PostConstruct
    public void init() {
        DriverManagerDataSource ds = new DriverManagerDataSource();
        ds.setDriverClassName("com.mysql.cj.jdbc.Driver");
        ds.setUrl(dbUrl);
        ds.setUsername(dbUser);
        ds.setPassword(dbPassword);
        this.jdbc = new JdbcTemplate(ds);

        try {
            jdbc.execute("""
                    CREATE TABLE IF NOT EXISTS audit_logs (
                        id BIGINT AUTO_INCREMENT PRIMARY KEY,
                        service_name VARCHAR(80) NOT NULL,
                        action VARCHAR(80) NOT NULL,
                        actor VARCHAR(150) NULL,
                        actor_role VARCHAR(40) NULL,
                        target_type VARCHAR(60) NULL,
                        target_id VARCHAR(80) NULL,
                        message TEXT NULL,
                        ip_address VARCHAR(80) NOT NULL,
                        public_ip VARCHAR(80) NULL,
                        user_agent VARCHAR(500) NULL,
                        status VARCHAR(30) NOT NULL DEFAULT 'SUCCESS',
                        created_at DATETIME NOT NULL,
                        INDEX idx_audit_created (created_at),
                        INDEX idx_audit_service (service_name),
                        INDEX idx_audit_action (action),
                        INDEX idx_audit_ip (ip_address)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """);
            log.info("[AuditLogService] Đã kết nối DB riêng audit_logs_db và sẵn sàng bảng audit_logs.");
        } catch (Exception ex) {
            log.error("[AuditLogService] Lỗi khởi tạo audit_logs_db: {}", ex.getMessage());
        }
    }

    public void record(
            String serviceName,
            String action,
            String actor,
            String actorRole,
            String targetType,
            String targetId,
            String message,
            String clientIp,
            String userAgent,
            String status) {
        if (jdbc == null) return;
        try {
            String publicIp = clientIpUtil.resolvePublicIp();
            String safeIp = clientIpUtil.normalize(clientIp);
            if (safeIp.equals("unknown") || safeIp.isBlank()) {
                safeIp = publicIp;
            }
            jdbc.update(
                    """
                    INSERT INTO audit_logs
                      (service_name, action, actor, actor_role, target_type, target_id, message, ip_address, public_ip, user_agent, status, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    truncate(serviceName, 80, "notification-service"),
                    truncate(action, 80, "EVENT"),
                    truncate(actor, 150, "SYSTEM"),
                    truncate(actorRole, 40, null),
                    truncate(targetType, 60, null),
                    truncate(targetId, 80, null),
                    message,
                    truncate(safeIp, 80, "unknown"),
                    truncate(publicIp, 80, null),
                    truncate(userAgent, 500, "SYSTEM"),
                    truncate(status, 30, "SUCCESS"),
                    Timestamp.valueOf(LocalDateTime.now())
            );
        } catch (Exception ex) {
            log.warn("[AuditLogService] Không ghi được log vào audit_logs_db: {}", ex.getMessage());
        }
    }

    public Map<String, Object> search(String service, String action, String keyword, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));

        StringBuilder where = new StringBuilder(" WHERE 1=1 ");
        List<Object> params = new ArrayList<>();

        if (service != null && !service.isBlank()) {
            where.append(" AND service_name = ? ");
            params.add(service.trim());
        }
        if (action != null && !action.isBlank()) {
            where.append(" AND action = ? ");
            params.add(action.trim());
        }
        if (keyword != null && !keyword.isBlank()) {
            String like = "%" + keyword.trim().toLowerCase() + "%";
            where.append(" AND (LOWER(COALESCE(message,'')) LIKE ? OR LOWER(COALESCE(actor,'')) LIKE ? OR LOWER(COALESCE(ip_address,'')) LIKE ? OR LOWER(COALESCE(public_ip,'')) LIKE ? OR LOWER(COALESCE(target_id,'')) LIKE ?) ");
            params.add(like);
            params.add(like);
            params.add(like);
            params.add(like);
            params.add(like);
        }

        Long total = jdbc.queryForObject("SELECT COUNT(*) FROM audit_logs " + where, Long.class, params.toArray());
        long totalCount = total == null ? 0 : total;

        List<Object> pageParams = new ArrayList<>(params);
        pageParams.add(safeSize);
        pageParams.add(safePage * safeSize);

        List<Map<String, Object>> rows = jdbc.query(
                "SELECT id, service_name, action, actor, actor_role, target_type, target_id, message, ip_address, public_ip, user_agent, status, created_at " +
                        "FROM audit_logs " + where + " ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?",
                (rs, rowNum) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", rs.getLong("id"));
                    m.put("serviceName", rs.getString("service_name"));
                    m.put("action", rs.getString("action"));
                    m.put("actor", rs.getString("actor"));
                    m.put("actorRole", rs.getString("actor_role"));
                    m.put("targetType", rs.getString("target_type"));
                    m.put("targetId", rs.getString("target_id"));
                    m.put("message", rs.getString("message"));
                    m.put("ipAddress", rs.getString("ip_address"));
                    m.put("publicIp", rs.getString("public_ip"));
                    m.put("userAgent", rs.getString("user_agent"));
                    m.put("status", rs.getString("status"));
                    Timestamp ts = rs.getTimestamp("created_at");
                    m.put("createdAt", ts != null ? ts.toLocalDateTime().toString() : null);
                    return m;
                },
                pageParams.toArray()
        );

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("content", rows);
        out.put("page", safePage);
        out.put("size", safeSize);
        out.put("totalElements", totalCount);
        out.put("totalPages", (int) Math.ceil((double) totalCount / safeSize));
        out.put("database", "audit_logs_db");
        out.put("publicIp", clientIpUtil.resolvePublicIp());
        return out;
    }

    public void deleteById(Long id) {
        if (jdbc == null || id == null) return;
        jdbc.update("DELETE FROM audit_logs WHERE id = ?", id);
    }

    private String truncate(String s, int max, String fallback) {
        if (s == null || s.isBlank()) return fallback;
        String t = s.trim();
        return t.length() > max ? t.substring(0, max) : t;
    }
}
