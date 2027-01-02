package com.example.payment_service.controller;

import com.example.payment_service.dto.SepayCreateRequest;
import com.example.payment_service.service.PaymentAuditLogger;
import com.example.payment_service.service.SepayService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/payments/sepay")
public class SepayController {

    private final SepayService sepayService;
    private final PaymentAuditLogger auditLogger;

    public SepayController(SepayService sepayService, PaymentAuditLogger auditLogger) {
        this.sepayService = sepayService;
        this.auditLogger = auditLogger;
    }

    @PostMapping("/create")
    public ResponseEntity<Map<String, Object>> createCheckout(
            @Valid @RequestBody SepayCreateRequest request,
            HttpServletRequest httpRequest) {
        Map<String, Object> res = sepayService.createCheckout(request);
        auditLogger.logAsync(
                "SEPAY_CREATED",
                String.valueOf(request.orderId()),
                "Khởi tạo thanh toán SePay cho đơn #" + request.orderId(),
                "SUCCESS",
                httpRequest
        );
        return ResponseEntity.ok(res);
    }

    @GetMapping("/return")
    public ResponseEntity<Map<String, Object>> handleReturn(
            @RequestParam(required = false) String invoice,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long orderId,
            HttpServletRequest httpRequest) {
        Map<String, Object> res = sepayService.confirmReturn(invoice, status, orderId);
        boolean ok = Boolean.TRUE.equals(res.get("success")) || "PAID".equalsIgnoreCase(String.valueOf(res.get("status")));
        auditLogger.logAsync(
                ok ? "SEPAY_PAID" : "SEPAY_FAILED",
                orderId != null ? String.valueOf(orderId) : invoice,
                ok ? "Thanh toán SePay thành công đơn #" + orderId : "Thanh toán SePay chưa hoàn tất (" + status + ")",
                ok ? "SUCCESS" : "FAILED",
                httpRequest
        );
        return ResponseEntity.ok(res);
    }

    @PostMapping("/ipn")
    public ResponseEntity<Map<String, Object>> handleIpn(
            @RequestBody Map<String, Object> payload,
            HttpServletRequest httpRequest) {
        Map<String, Object> res = sepayService.handleIpn(payload);
        auditLogger.logAsync(
                "SEPAY_IPN",
                null,
                "Nhận webhook SePay IPN",
                "SUCCESS",
                httpRequest
        );
        return ResponseEntity.ok(res);
    }
}
