package com.example.notification_service.messaging;

import com.example.notification_service.config.RabbitMQConfig;
import com.example.notification_service.dto.NotificationRequest;
import com.example.notification_service.dto.NotificationResponse;
import com.example.notification_service.dto.OrderNotificationEvent;
import com.example.notification_service.service.AuditLogService;
import com.example.notification_service.service.GmailSmtpService;
import com.example.notification_service.service.NotificationService;
import com.example.notification_service.util.ClientIpUtil;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
public class OrderNotificationConsumer {

    private static final Logger log = LoggerFactory.getLogger(OrderNotificationConsumer.class);

    private final NotificationService notificationService;
    private final GmailSmtpService gmailSmtpService;
    private final AuditLogService auditLogService;
    private final ClientIpUtil clientIpUtil;

    public OrderNotificationConsumer(
            NotificationService notificationService,
            GmailSmtpService gmailSmtpService,
            AuditLogService auditLogService,
            ClientIpUtil clientIpUtil) {
        this.notificationService = notificationService;
        this.gmailSmtpService = gmailSmtpService;
        this.auditLogService = auditLogService;
        this.clientIpUtil = clientIpUtil;
    }

    @RabbitListener(queues = RabbitMQConfig.ORDER_NOTIFICATION_QUEUE)
    public void handleOrderNotification(OrderNotificationEvent event) {
        log.info("NotificationService Consumer - Nhận Message orderId={}, eventId={}",
                event != null ? event.orderId() : null,
                event != null ? event.eventId() : null);

        if (event == null
                || event.orderId() == null || event.orderId() <= 0
                || event.type() == null || event.type().isBlank()
                || event.title() == null || event.title().isBlank()
                || event.message() == null || event.message().isBlank()) {
            String errorMsg = "Dữ liệu thông báo đơn hàng không hợp lệ: " + event;
            log.error("NotificationService Consumer [ERROR] - {}", errorMsg);
            throw new AmqpRejectAndDontRequeueException(errorMsg);
        }

        // Chống xử lý trùng lặp Message (Idempotency)
        if (notificationService.existsByEventId(event.eventId())) {
            log.warn("Bỏ qua Message trùng lặp eventId={}", event.eventId());
            return;
        }

        NotificationRequest request = new NotificationRequest(
                event.customerId(),
                event.orderId(),
                event.type(),
                event.channel(),
                event.title(),
                event.message()
        );

        NotificationResponse saved = notificationService.create(request, event.eventId());
        log.info("Đã lưu thông báo #{} cho đơn hàng #{} (eventId={})", saved.id(), saved.orderId(), event.eventId());

        // Ghi nhật ký vào DB riêng audit_logs_db kèm IP public hiện tại
        auditLogService.record(
                "order-service",
                "IN_APP".equalsIgnoreCase(event.channel()) ? "ORDER_REMINDER" : "ORDER_NOTIFICATION",
                event.customerId() != null ? "CUSTOMER #" + event.customerId() : "SYSTEM",
                null,
                "ORDER",
                String.valueOf(saved.orderId()),
                event.title() + " — " + event.message(),
                clientIpUtil.resolvePublicIp(),
                "RabbitMQ Consumer",
                "SUCCESS"
        );

        // Chỉ gửi email khi channel khác IN_APP (tránh spam Gmail từ nhắc nhở định kỳ của OrderScheduler)
        if (!"IN_APP".equalsIgnoreCase(event.channel())) {
            gmailSmtpService.sendOrderConfirmationAsync(event);
        }
    }
}
