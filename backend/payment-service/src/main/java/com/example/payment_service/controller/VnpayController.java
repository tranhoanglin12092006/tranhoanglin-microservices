package com.example.payment_service.controller;

import com.example.payment_service.dto.VnpayCreateRequest;
import com.example.payment_service.service.PaymentAuditLogger;
import com.example.payment_service.service.VnpayService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/payments/vnpay")
public class VnpayController {

    private final VnpayService vnpayService;
    private final PaymentAuditLogger auditLogger;

    public VnpayController(VnpayService vnpayService, PaymentAuditLogger auditLogger) {
        this.vnpayService = vnpayService;
        this.auditLogger = auditLogger;
    }

    @PostMapping("/create")
    public ResponseEntity<Map<String, Object>> createPayment(
            @Valid @RequestBody VnpayCreateRequest request,
            HttpServletRequest httpRequest) {
        Map<String, Object> res = vnpayService.createPaymentUrl(request, httpRequest);
        auditLogger.logAsync(
                "VNPAY_CREATED",
                String.valueOf(request.orderId()),
                "Khởi tạo thanh toán VNPay cho đơn #" + request.orderId() + " (" + request.amount() + "đ)",
                "SUCCESS",
                httpRequest
        );
        return ResponseEntity.ok(res);
    }

    @GetMapping("/return")
    public ResponseEntity<Map<String, Object>> handleReturn(
            @RequestParam Map<String, String> params,
            HttpServletRequest httpRequest) {
        Map<String, Object> res = vnpayService.verifyAndProcessReturn(params);
        boolean ok = Boolean.TRUE.equals(res.get("success"));
        String orderId = res.get("orderId") != null ? String.valueOf(res.get("orderId")) : params.getOrDefault("vnp_TxnRef", "");
        auditLogger.logAsync(
                ok ? "VNPAY_PAID" : "VNPAY_FAILED",
                orderId,
                ok ? "Thanh toán VNPay thành công đơn #" + orderId : "Thanh toán VNPay thất bại/hủy đơn #" + orderId + " (code=" + params.getOrDefault("vnp_ResponseCode", "") + ")",
                ok ? "SUCCESS" : "FAILED",
                httpRequest
        );
        return ResponseEntity.ok(res);
    }

    @GetMapping("/ipn")
    public ResponseEntity<Map<String, String>> handleIpn(@RequestParam Map<String, String> params) {
        return ResponseEntity.ok(vnpayService.processIpn(params));
    }
}
