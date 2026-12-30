package com.example.payment_service.controller;

import com.example.payment_service.dto.SepayCreateRequest;
import com.example.payment_service.service.SepayService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/payments/sepay")
public class SepayController {

    private final SepayService sepayService;

    public SepayController(SepayService sepayService) {
        this.sepayService = sepayService;
    }

    @PostMapping("/create")
    public ResponseEntity<Map<String, Object>> createCheckout(@Valid @RequestBody SepayCreateRequest request) {
        return ResponseEntity.ok(sepayService.createCheckout(request));
    }

    @GetMapping("/return")
    public ResponseEntity<Map<String, Object>> handleReturn(
            @RequestParam(required = false) String invoice,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long orderId) {
        return ResponseEntity.ok(sepayService.confirmReturn(invoice, status, orderId));
    }

    @PostMapping("/ipn")
    public ResponseEntity<Map<String, Object>> handleIpn(@RequestBody Map<String, Object> payload) {
        return ResponseEntity.ok(sepayService.handleIpn(payload));
    }
}
