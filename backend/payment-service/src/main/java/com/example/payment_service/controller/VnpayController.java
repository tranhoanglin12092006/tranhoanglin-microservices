package com.example.payment_service.controller;

import com.example.payment_service.dto.VnpayCreateRequest;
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

    public VnpayController(VnpayService vnpayService) {
        this.vnpayService = vnpayService;
    }

    @PostMapping("/create")
    public ResponseEntity<Map<String, Object>> createPayment(
            @Valid @RequestBody VnpayCreateRequest request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(vnpayService.createPaymentUrl(request, httpRequest));
    }

    @GetMapping("/return")
    public ResponseEntity<Map<String, Object>> handleReturn(@RequestParam Map<String, String> params) {
        return ResponseEntity.ok(vnpayService.verifyAndProcessReturn(params));
    }

    @GetMapping("/ipn")
    public ResponseEntity<Map<String, String>> handleIpn(@RequestParam Map<String, String> params) {
        return ResponseEntity.ok(vnpayService.processIpn(params));
    }
}
