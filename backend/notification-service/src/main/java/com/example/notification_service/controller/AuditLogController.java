package com.example.notification_service.controller;

import com.example.notification_service.service.AuditLogService;
import com.example.notification_service.util.ClientIpUtil;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/audit-logs")
public class AuditLogController {

    private final AuditLogService auditLogService;
    private final ClientIpUtil clientIpUtil;

    public AuditLogController(AuditLogService auditLogService, ClientIpUtil clientIpUtil) {
        this.auditLogService = auditLogService;
        this.clientIpUtil = clientIpUtil;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> search(
            @RequestParam(required = false) String service,
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(auditLogService.search(service, action, keyword, page, size));
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> create(@RequestBody Map<String, Object> body, HttpServletRequest request) {
        String ip = body.get("ipAddress") != null && !String.valueOf(body.get("ipAddress")).isBlank()
                ? String.valueOf(body.get("ipAddress")).trim()
                : clientIpUtil.extractClientIp(request);
        String ua = body.get("userAgent") != null && !String.valueOf(body.get("userAgent")).isBlank()
                ? String.valueOf(body.get("userAgent")).trim()
                : clientIpUtil.extractUserAgent(request);

        auditLogService.record(
                str(body, "serviceName", "frontend"),
                str(body, "action", "EVENT"),
                str(body, "actor", "USER"),
                str(body, "actorRole", null),
                str(body, "targetType", null),
                str(body, "targetId", null),
                str(body, "message", ""),
                ip,
                ua,
                str(body, "status", "SUCCESS")
        );

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("ok", true);
        res.put("database", "audit_logs_db");
        res.put("ipAddress", ip);
        res.put("publicIp", clientIpUtil.resolvePublicIp());
        return ResponseEntity.ok(res);
    }

    @GetMapping("/my-ip")
    public ResponseEntity<Map<String, Object>> myIp(HttpServletRequest request) {
        String clientIp = clientIpUtil.extractClientIp(request);
        String publicIp = clientIpUtil.resolvePublicIp();
        return ResponseEntity.ok(Map.of(
                "clientIp", clientIp,
                "publicIp", publicIp,
                "isLocal", clientIpUtil.isLocalIp(clientIp),
                "userAgent", clientIpUtil.extractUserAgent(request)
        ));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        auditLogService.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private String str(Map<String, Object> body, String key, String fallback) {
        Object v = body.get(key);
        if (v == null) return fallback;
        String s = String.valueOf(v).trim();
        return s.isBlank() ? fallback : s;
    }
}
