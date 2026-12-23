package com.example.notification_service.controller;

import com.example.notification_service.dto.NotificationRequest;
import com.example.notification_service.dto.NotificationResponse;
import com.example.notification_service.service.GmailSmtpService;
import com.example.notification_service.service.NotificationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService service;
    private final GmailSmtpService gmailSmtpService;

    public NotificationController(NotificationService service, GmailSmtpService gmailSmtpService) {
        this.service = service;
        this.gmailSmtpService = gmailSmtpService;
    }

    @GetMapping
    public ResponseEntity<List<NotificationResponse>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<NotificationResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @PostMapping
    public ResponseEntity<NotificationResponse> create(@Valid @RequestBody NotificationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<NotificationResponse> markAsRead(@PathVariable Long id) {
        return ResponseEntity.ok(service.markAsRead(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/test-email")
    public ResponseEntity<java.util.Map<String, String>> testEmail(@RequestBody java.util.Map<String, String> body) {
        String to = body.getOrDefault("to", "").trim();
        if (to.isBlank()) {
            return ResponseEntity.badRequest().body(java.util.Map.of("message", "Vui lòng truyền trường 'to' (email người nhận)."));
        }
        try {
            String subject = body.getOrDefault("subject", "[VELOX STUDIO] Kiểm tra gửi email thành công");
            String html = "<div style=\"font-family:sans-serif;padding:24px;\"><h2>VELOX STUDIO</h2><p>Hệ thống gửi email qua Gmail SMTP + RabbitMQ đã hoạt động thành công!</p></div>";
            gmailSmtpService.sendHtmlEmail(to, subject, html);
            return ResponseEntity.ok(java.util.Map.of("message", "Đã gửi email test thành công tới " + to));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(java.util.Map.of("message", "Gửi email thất bại: " + ex.getMessage()));
        }
    }
}
