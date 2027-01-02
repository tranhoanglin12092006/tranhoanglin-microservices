package com.example.order_service.controller;

import com.example.order_service.entity.ElectronicInvoice;
import com.example.order_service.service.ElectronicInvoiceService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/orders")
public class InvoiceController {

    private final ElectronicInvoiceService invoiceService;

    public InvoiceController(ElectronicInvoiceService invoiceService) {
        this.invoiceService = invoiceService;
    }

    public record IssueInvoiceRequest(
            String buyerCompanyName,
            String buyerTaxCode,
            String buyerAddress,
            String buyerEmail,
            Integer vatRate
    ) {}

    @GetMapping("/invoices/status")
    public Map<String, Object> configStatus() {
        return invoiceService.getConfigStatus();
    }

    @GetMapping("/invoices")
    public List<ElectronicInvoice> listAll() {
        return invoiceService.getAll();
    }

    @GetMapping("/{orderId}/invoice")
    public ResponseEntity<ElectronicInvoice> getByOrder(@PathVariable Long orderId) {
        return invoiceService.getByOrderId(orderId)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PostMapping("/{orderId}/invoice")
    public ResponseEntity<ElectronicInvoice> issue(
            @PathVariable Long orderId,
            @RequestBody(required = false) IssueInvoiceRequest req) {
        ElectronicInvoice saved = invoiceService.issueForOrder(
                orderId,
                req != null ? req.buyerCompanyName() : null,
                req != null ? req.buyerTaxCode() : null,
                req != null ? req.buyerAddress() : null,
                req != null ? req.buyerEmail() : null,
                req != null ? req.vatRate() : 8
        );
        return ResponseEntity.ok(saved);
    }

    @PostMapping("/{orderId}/invoice/cancel")
    public ResponseEntity<ElectronicInvoice> cancel(@PathVariable Long orderId) {
        return ResponseEntity.ok(invoiceService.cancelForOrder(orderId));
    }

    @GetMapping(value = "/{orderId}/invoice/html", produces = MediaType.TEXT_HTML_VALUE + ";charset=UTF-8")
    public ResponseEntity<String> printableHtml(@PathVariable Long orderId) {
        return ResponseEntity.ok(invoiceService.renderPrintableHtml(orderId));
    }
}
