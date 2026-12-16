package com.example.notification_service.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "notifications")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "customer_id")
    private Long customerId;

    @Column(name = "order_id")
    private Long orderId;

    @Column(name = "type", length = 50, nullable = false)
    private String type;

    @Column(name = "channel", length = 30, nullable = false)
    private String channel;

    @Column(name = "title", length = 200, nullable = false)
    private String title;

    @Column(name = "message", length = 1000, nullable = false)
    private String message;

    @Column(name = "status", length = 30, nullable = false)
    private String status;

    @Column(name = "event_id", length = 64, unique = true)
    private String eventId;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public Notification(Long id, Long customerId, Long orderId, String type, String channel,
                        String title, String message, String status, LocalDateTime createdAt) {
        this(id, customerId, orderId, type, channel, title, message, status, null, createdAt);
    }
}
