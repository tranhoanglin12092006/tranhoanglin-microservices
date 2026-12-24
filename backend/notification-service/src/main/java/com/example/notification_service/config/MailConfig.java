package com.example.notification_service.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConfigurationProperties(prefix = "mail")
@Getter
@Setter
public class MailConfig {
    private boolean enabled = true;
    private String host = "smtp.gmail.com";
    private int port = 465;
    private String username;
    private String password;
    private String fromName = "VELOX STUDIO";
    private String userServiceUrl = "http://localhost:8083";
    private String orderServiceUrl = "http://localhost:8082";
    private String productServiceUrl = "http://localhost:8081";
}
