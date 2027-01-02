package com.example.notification_service.controller;

import com.example.notification_service.dto.NotificationRequest;
import com.example.notification_service.dto.NotificationResponse;
import com.example.notification_service.service.AuditLogService;
import com.example.notification_service.service.GmailSmtpService;
import com.example.notification_service.service.NotificationService;
import com.example.notification_service.util.ClientIpUtil;
import jakarta.servlet.http.HttpServletRequest;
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
    private final AuditLogService auditLogService;
    private final ClientIpUtil clientIpUtil;

    public NotificationController(
            NotificationService service,
            GmailSmtpService gmailSmtpService,
            AuditLogService auditLogService,
            ClientIpUtil clientIpUtil) {
        this.service = service;
        this.gmailSmtpService = gmailSmtpService;
        this.auditLogService = auditLogService;
        this.clientIpUtil = clientIpUtil;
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
    public ResponseEntity<NotificationResponse> create(@Valid @RequestBody NotificationRequest request, HttpServletRequest httpReq) {
        NotificationResponse saved = service.create(request);
        auditLogService.record(
                "notification-service",
                "NOTIFICATION_CREATED",
                request.customerId() != null ? "CUSTOMER #" + request.customerId() : "ADMIN",
                null,
                "NOTIFICATION",
                String.valueOf(saved.id()),
                saved.title() + " — " + saved.message(),
                clientIpUtil.extractClientIp(httpReq),
                clientIpUtil.extractUserAgent(httpReq),
                "SUCCESS"
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<NotificationResponse> markAsRead(@PathVariable Long id) {
        return ResponseEntity.ok(service.markAsRead(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, HttpServletRequest httpReq) {
        service.delete(id);
        auditLogService.record(
                "notification-service",
                "NOTIFICATION_DELETED",
                "ADMIN",
                "ADMIN",
                "NOTIFICATION",
                String.valueOf(id),
                "Đã xóa thông báo #" + id,
                clientIpUtil.extractClientIp(httpReq),
                clientIpUtil.extractUserAgent(httpReq),
                "SUCCESS"
        );
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/test-email")
    public ResponseEntity<java.util.Map<String, String>> testEmail(@RequestBody java.util.Map<String, String> body, HttpServletRequest httpReq) {
        String to = body.getOrDefault("to", "").trim();
        if (to.isBlank()) {
            return ResponseEntity.badRequest().body(java.util.Map.of("message", "Vui lòng truyền trường 'to' (email người nhận)."));
        }
        try {
            String orderIdStr = body.getOrDefault("orderId", "").trim();
            if (!orderIdStr.isBlank()) {
                Long orderId = Long.parseLong(orderIdStr);
                gmailSmtpService.sendOrderEmailNow(to, orderId);
                auditLogService.record(
                        "notification-service",
                        "ORDER_EMAIL_SENT",
                        to,
                        "SYSTEM",
                        "ORDER",
                        String.valueOf(orderId),
                        "Đã gửi email đơn hàng #" + orderId + " tới " + to,
                        clientIpUtil.extractClientIp(httpReq),
                        clientIpUtil.extractUserAgent(httpReq),
                        "SUCCESS"
                );
                return ResponseEntity.ok(java.util.Map.of("message", "Đã gửi email đơn hàng #" + orderId + " (kèm tên & ảnh sản phẩm) tới " + to));
            }
            String subject = body.getOrDefault("subject", "[VELOX STUDIO] Kiểm tra gửi email thành công");
            String html = "<div style=\"font-family:sans-serif;padding:24px;\"><h2>VELOX STUDIO</h2><p>Hệ thống gửi email qua Gmail SMTP + RabbitMQ đã hoạt động thành công!</p></div>";
            gmailSmtpService.sendHtmlEmail(to, subject, html);
            auditLogService.record(
                    "notification-service",
                    "TEST_EMAIL_SENT",
                    to,
                    "SYSTEM",
                    "EMAIL",
                    to,
                    "Đã gửi email test tới " + to,
                    clientIpUtil.extractClientIp(httpReq),
                    clientIpUtil.extractUserAgent(httpReq),
                    "SUCCESS"
            );
            return ResponseEntity.ok(java.util.Map.of("message", "Đã gửi email test thành công tới " + to));
        } catch (Exception ex) {
            auditLogService.record(
                    "notification-service",
                    "ORDER_EMAIL_FAILED",
                    to,
                    "SYSTEM",
                    "EMAIL",
                    to,
                    "Lỗi gửi email tới " + to + ": " + ex.getMessage(),
                    clientIpUtil.extractClientIp(httpReq),
                    clientIpUtil.extractUserAgent(httpReq),
                    "FAILED"
            );
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(java.util.Map.of("message", "Gửi email thất bại: " + ex.getMessage()));
        }
    }

    @PostMapping("/contact-reply")
    public ResponseEntity<java.util.Map<String, String>> sendContactReply(@RequestBody java.util.Map<String, String> body, HttpServletRequest httpReq) {
        String to = body.getOrDefault("to", "").trim();
        String replyMessage = body.getOrDefault("replyMessage", "").trim();
        if (to.isBlank()) {
            return ResponseEntity.badRequest().body(java.util.Map.of("message", "Thiếu địa chỉ email người nhận."));
        }
        if (replyMessage.isBlank()) {
            return ResponseEntity.badRequest().body(java.util.Map.of("message", "Vui lòng nhập nội dung phản hồi."));
        }
        try {
            gmailSmtpService.sendContactReplyEmail(
                    to,
                    body.getOrDefault("fullName", ""),
                    body.getOrDefault("subject", ""),
                    body.getOrDefault("originalMessage", ""),
                    replyMessage
            );
            auditLogService.record(
                    "notification-service",
                    "CONTACT_REPLY_SENT",
                    "ADMIN",
                    "ADMIN",
                    "CONTACT",
                    to,
                    "Đã gửi email phản hồi liên hệ tới " + to,
                    clientIpUtil.extractClientIp(httpReq),
                    clientIpUtil.extractUserAgent(httpReq),
                    "SUCCESS"
            );
            return ResponseEntity.ok(java.util.Map.of("message", "Đã gửi email phản hồi thành công tới " + to));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(java.util.Map.of("message", "Gửi email phản hồi thất bại: " + ex.getMessage()));
        }
    }

    @PostMapping("/otp-email")
    public ResponseEntity<java.util.Map<String, String>> sendOtpEmail(@RequestBody java.util.Map<String, String> body, HttpServletRequest httpReq) {
        String to = body.getOrDefault("to", "").trim();
        String otp = body.getOrDefault("otp", "").trim();
        if (to.isBlank() || otp.isBlank()) {
            return ResponseEntity.badRequest().body(java.util.Map.of("message", "Thiếu email người nhận hoặc mã OTP."));
        }
        try {
            gmailSmtpService.sendOtpEmail(to, otp);
            auditLogService.record(
                    "notification-service",
                    "OTP_EMAIL_SENT",
                    to,
                    "USER",
                    "PASSWORD_RESET",
                    to,
                    "Đã gửi mã OTP đặt lại mật khẩu tới " + to,
                    clientIpUtil.extractClientIp(httpReq),
                    clientIpUtil.extractUserAgent(httpReq),
                    "SUCCESS"
            );
            return ResponseEntity.ok(java.util.Map.of("message", "Đã gửi mã OTP tới " + to));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(java.util.Map.of("message", "Không thể gửi email OTP: " + ex.getMessage()));
        }
    }
}
