package com.example.product_service.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/products")
public class InstanceController {

    @Value("${server.port}")
    private String port;

    @Value("${app.message:Welcome to Product Service}")
    private String message;

    @GetMapping("/instance")
    public String getInstance() {
        return "Product Service - Port: " + port;
    }

    @GetMapping("/message")
    public String getMessage() {
        return message;
    }
}
